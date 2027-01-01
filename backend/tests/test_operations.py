"""Daily AI limits, error alerts and the owner's totals."""

from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

import pytest

import alerts
import db
import emailer
import main
import metrics
import usage
from conftest import APPLE, JPEG, gemini_error


def photo(client):
    return client.post("/api/recognize", files={"image": ("p.jpg", JPEG, "image/jpeg")})


def rows(sql, *params):
    conn = db.get_conn()
    try:
        return [dict(r) for r in conn.execute(sql, params).fetchall()]
    finally:
        conn.close()


def run(sql, *params):
    conn = db.get_conn()
    conn.execute(sql, params)
    conn.commit()
    conn.close()


@pytest.fixture
def mails(monkeypatch):
    sent = []
    monkeypatch.setenv("ALERT_EMAIL", "owner@example.com")
    monkeypatch.setenv("RESEND_API_KEY", "test")
    monkeypatch.setattr(emailer, "send_email", lambda *a: sent.append(a) or True)
    return sent


# --- limits ----------------------------------------------------------------

def test_daily_photo_limit_stops_before_calling_the_provider(client, gemini, monkeypatch):
    monkeypatch.setenv("AI_PHOTOS_PER_DAY", "2")
    assert client.get("/api/ai/usage").json()["photos"] == {"limit": 2, "left": 2}
    assert [photo(client).status_code for _ in range(3)] == [200, 200, 429]
    assert len(gemini.calls) == 2
    r = photo(client)
    assert r.json()["code"] == "daily_user" and r.json()["limit"] == 2
    assert 1 <= r.json()["hours"] <= 24 and int(r.headers["retry-after"]) > 0
    assert client.get("/api/ai/usage").json()["photos"]["left"] == 0


def test_service_budget_covers_everyone_and_survives_account_deletion(client, gemini, user_id, monkeypatch, mails):
    monkeypatch.setenv("AI_TOTAL_PER_DAY", "1")
    assert photo(client).status_code == 200
    run("DELETE FROM usage_daily WHERE user_id = ?", user_id)  # as if signing up again
    r = photo(client)
    assert r.status_code == 429 and r.json()["code"] == "daily_service"
    assert rows("SELECT n FROM usage_daily WHERE user_id = ?", user_id) == []  # not charged
    assert len(gemini.calls) == 1
    assert len(mails) == 1 and "DailyBudgetReached" in mails[0][1]


def test_zero_switches_paid_ai_off(client, gemini, monkeypatch):
    monkeypatch.setenv("AI_TOTAL_PER_DAY", "0")
    assert photo(client).status_code == 429
    assert gemini.calls == []


def test_parallel_requests_cannot_pass_the_limit(user_id, monkeypatch):
    monkeypatch.setenv("AI_PHOTOS_PER_DAY", "5")

    def attempt(_):
        try:
            usage.take(user_id, "photo")
            return True
        except usage.DailyLimit:
            return False

    with ThreadPoolExecutor(8) as pool:
        assert sum(pool.map(attempt, range(20))) == 5


def test_an_outage_is_not_charged_to_the_person(client, gemini, user_id):
    gemini.responses = {None: [gemini_error(503)]}
    r = photo(client)
    assert r.json()["foods"] == [] and "outage" not in r.json()
    assert usage.left(user_id, "photo") == 10
    assert rows("SELECT n FROM daily_counters WHERE name = 'ai'") == [{"n": 1}]
    assert rows("SELECT source, kind FROM error_log") == [{"source": "ai", "kind": "PhotoServiceDown"}]


def test_nothing_is_counted_without_a_provider(client, user_id):
    assert photo(client).json()["available"] is False
    assert usage.left(user_id, "photo") == 10
    assert client.get("/api/ai/usage").json()["available"] is False


# --- errors ----------------------------------------------------------------

def test_server_error_is_logged_without_personal_data(client, monkeypatch, mails):
    import routers.diary as diary

    def broken():
        raise RuntimeError("secret ana@example.com")

    monkeypatch.setattr(diary, "get_conn", broken)
    headers = {"Origin": "http://localhost:5173"}
    for _ in range(3):
        r = client.get("/api/diary/2026-12-31", headers=headers)
        assert r.status_code == 500 and "secret" not in r.text
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"
    (row,) = rows("SELECT * FROM error_log")
    assert row["n"] == 3 and row["kind"] == "RuntimeError"
    assert row["place"].startswith("GET /api/diary/{")
    assert "ana@" not in str(row) and "2026" not in row["place"]
    assert len(mails) == 1 and "ana@" not in str(mails)


def test_alert_still_goes_out_when_the_database_is_down(monkeypatch, mails):
    def down():
        raise ConnectionError

    monkeypatch.setattr(alerts, "get_conn", down)
    alerts.report("server", "OperationalError", "GET /x")
    alerts.report("server", "OperationalError", "GET /x")
    assert len(mails) == 1


def test_browser_errors_are_cleaned_limited_and_cannot_use_up_server_alerts(anon_client, mails):
    def send(**extra):
        return anon_client.post("/api/client-errors", json={"kind": "TypeError", "page": "/", **extra}).status_code

    assert send(page="/product/7702001?x=ana@example.com", at="index-a1.js:1:20") == 202
    assert rows("SELECT place FROM error_log") == [{"place": "/product/:id at index-a1.js:1:20"}]
    assert send(kind="<script>") == 422
    assert send(at="https://evil.example/x") == 422
    codes = [send(at=f"a.js:1:{i}") for i in range(12)]
    assert codes.count(202) == 9 and codes[-1] == 429
    assert len(mails) == 5
    alerts.report("server", "ValueError", "GET /x")
    assert len(mails) == 6


# --- totals ----------------------------------------------------------------

def test_came_back_only_counts_people_whose_days_have_passed():
    today = date(2027, 3, 1)
    joined = {1: today - timedelta(days=40), 2: today - timedelta(days=40), 3: today - timedelta(days=6)}
    logged = {1: {joined[1] + timedelta(days=30)}, 2: {joined[2], joined[2] + timedelta(days=6)}, 3: {today}}
    result = {r["name"]: (r["people"], r["back"]) for r in metrics.came_back(joined, logged, today)}
    assert result == {"first_week": (2, 1), "second_week": (2, 0), "after_month": (2, 1)}


def test_totals_are_for_the_owner_only_and_exclude_them(client, user_id, monkeypatch):
    assert client.get("/api/insights").status_code == 404
    before = metrics.summary(user_id)
    monkeypatch.setenv("ADMIN_USER_ID", str(user_id))
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")
    conn = db.get_conn()
    other = db.insert_and_get_id(
        conn, "INSERT INTO users (email, password_hash) VALUES (?, 'x')", (f"{user_id}-other@example.com",))
    for uid in (user_id, other):
        food = db.insert_and_get_id(
            conn, "INSERT INTO foods (user_id, source, name, kcal_100g, protein_100g, carbs_100g, fat_100g) "
            "VALUES (?, 'ai', ?, 1, 1, 1, 1)", (uid, APPLE["name"]))
        conn.execute("INSERT INTO entries (user_id, food_id, date, meal_type, grams, created_at) "
                     "VALUES (?, ?, '2027-01-01', 'lunch', 100, ?)", (uid, food, now))
    conn.commit()
    conn.close()
    usage.record_open(user_id)
    usage.record_open(other)
    usage.record_open(other)
    r = client.get("/api/insights")
    body = r.json()
    assert body["accounts"] - before["accounts"] == 1
    assert body["logged_week"] - before["logged_week"] == 1
    assert body["opened_week"] == 1
    assert body["foods_week"]["photo"] - before["foods_week"]["photo"] == 1
    assert "@example.com" not in r.text and APPLE["name"] not in r.text


def test_opening_the_app_is_noted_and_deleted_with_the_account():
    from fastapi.testclient import TestClient

    main.app.dependency_overrides.clear()
    with TestClient(main.app) as c:
        email = f"{datetime.now().timestamp()}@example.com"
        signed = c.post("/api/auth/register", json={"email": email, "password": "test-only-1", "display_name": "A"}).json()
        uid, headers = signed["user"]["id"], {"Authorization": f"Bearer {signed['token']}"}
        assert signed["user"]["is_owner"] is False
        for _ in range(2):
            assert c.get("/api/me", headers=headers).json()["user"]["is_owner"] is False
        assert rows("SELECT kind, n FROM usage_daily WHERE user_id = ?", uid) == [{"kind": "open", "n": 1}]
        assert c.post("/api/me/delete", headers=headers, json={"password": "test-only-1"}).status_code == 200
    assert rows("SELECT 1 AS x FROM usage_daily WHERE user_id = ?", uid) == []
    assert rows("SELECT n FROM daily_counters WHERE name = 'deleted'") == [{"n": 1}]
