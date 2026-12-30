"""The camp: rewards pay once, nothing goes negative, nobody is punished."""

import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from hypothesis import given
from hypothesis import strategies as st

import auth
import main
from db import get_conn, insert_and_get_id
from game import clock, content, rules, service
from game.store import player

NOON = datetime(2026, 6, 10, 12, 30, tzinfo=timezone.utc)


class Camp:
    def __init__(self, monkeypatch):
        self.now = NOON
        monkeypatch.setattr(clock, "now", lambda: self.now)
        conn = get_conn()
        self.uid = insert_and_get_id(
            conn, "INSERT INTO users (email, password_hash) VALUES (?, ?)", (f"{uuid.uuid4()}@t.co", "x"))
        conn.execute("INSERT INTO profiles (user_id) VALUES (?)", (self.uid,))
        conn.commit()
        conn.close()
        main.app.dependency_overrides[auth.get_current_user] = lambda: {"id": self.uid, "email": "x"}
        self.http = TestClient(main.app)

    def call(self, method, path, body=None, ok=True):
        r = self.http.request(method, f"/api/game{path}", json=body)
        if ok:
            assert r.status_code < 300, r.text
            return r.json()
        return r

    def state(self):
        return self.call("GET", "/state")

    def start(self, starter="mosslet"):
        return self.call("POST", "/start", {"starter": starter})["state"]

    def later(self, **delta):
        self.now += timedelta(**delta)

    def cheat(self, xp=0, coins=0, friendship=None, items=None):
        """Set up a situation directly; still goes through the ledger."""
        with player(self.uid) as p:
            p.record(f"test:{uuid.uuid4()}", "test", xp=xp, coins=coins)
            for cid, points in (friendship or {}).items():
                p.befriend(cid, points)
            for item, qty in (items or {}).items():
                p.give(item, qty)

    def ledger(self):
        conn = get_conn()
        row = conn.execute(
            "SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(coins), 0) AS coins FROM game_events WHERE user_id = ?",
            (self.uid,)).fetchone()
        conn.close()
        return row["xp"], row["coins"]


@pytest.fixture
def camp(monkeypatch):
    c = Camp(monkeypatch)
    yield c
    main.app.dependency_overrides.clear()


def rid():
    return str(uuid.uuid4())


def log_meal(camp, kcal=100, grams=100):
    r = camp.http.post("/api/diary/entries", json={"date": "2026-06-10", "meal_type": "lunch", "grams": grams, "food": {
        "name": "Arroz con pollo", "kcal_100g": kcal, "protein_100g": 1, "carbs_100g": 1, "fat_100g": 1}})
    assert r.status_code == 201
    return r.json()["id"]


# ---------- content ----------

def test_catalog_is_complete_and_bilingual(camp):
    cat = camp.call("GET", "/catalog")
    assert len(cat["creatures"]) >= 20
    assert sorted(c["number"] for c in cat["creatures"]) == list(range(1, len(cat["creatures"]) + 1))
    for group in cat.values():
        for row in group:
            for key in ("name", "title", "description", "text"):
                if isinstance(row.get(key), dict):
                    assert row[key]["en"].strip() and row[key]["es"].strip(), row["id"]


def test_every_species_can_be_obtained():
    reachable = {content.COMPANION, *content.STARTERS, *(c["id"] for c in content.WILD)}
    for _ in range(3):
        reachable |= {e["to"] for cid in list(reachable) for e in content.CREATURES[cid]["evolves"]}
    assert reachable == set(content.CREATURES)


def test_every_habitat_has_visitors():
    for h in content.HABITATS:
        assert any(h in c["habitats"] for c in content.WILD)


def test_no_reward_or_quest_depends_on_the_body():
    text = json.dumps([rules.REWARDS, list(content.QUESTS.values()), list(content.ACHIEVEMENTS.values())]).lower()
    for word in ("kcal", "calorie", "caloría", "weight", "deficit", "goal", "water"):
        assert word not in text


# ---------- starting ----------

def test_no_game_until_started(camp):
    assert camp.state() == {"started": False}
    assert camp.call("POST", "/gather", ok=False).status_code == 409


def test_start_twice_is_harmless(camp):
    first = camp.start()
    assert camp.start("toastle") == first
    assert {c["id"] for c in first["creatures"]} == {"chiguilo", "mosslet"}


def test_cannot_start_with_a_legendary(camp):
    assert camp.call("POST", "/start", {"starter": "kunturi"}, ok=False).status_code == 422


# ---------- meals ----------

def test_meal_reward_ignores_calories_and_stops_after_three(camp):
    camp.start()
    base = camp.state()
    log_meal(camp, kcal=1, grams=1)
    small = camp.state()["xp"] - base["xp"]
    log_meal(camp, kcal=900, grams=3000)
    big = camp.state()["xp"] - base["xp"] - small
    assert small == big == rules.REWARDS["meal_logged"][0]
    for _ in range(5):
        log_meal(camp)
    assert camp.state()["xp"] - base["xp"] == 3 * small


def test_logging_works_without_the_game_and_when_it_breaks(camp, monkeypatch):
    log_meal(camp)
    camp.start()
    monkeypatch.setattr(service, "meal_logged", lambda p: 1 / 0)
    log_meal(camp)


def test_sharing_a_meal_suggests_a_dish_once(camp):
    camp.start()
    entry = log_meal(camp)
    first = camp.call("POST", "/share-meal", {"entry_id": entry, "creature": "mosslet"})["result"]
    again = camp.call("POST", "/share-meal", {"entry_id": entry, "creature": "mosslet"})["result"]
    assert first["recipe"] == "tropical_rice" and first["friendship"] > 0
    assert again["friendship"] == 0 and again["xp"] == 0


# ---------- visits ----------

def test_visits_arrive_through_the_day_and_pay_once(camp):
    camp.start()
    visitor = camp.state()["visitor"]
    assert camp.state()["visitor"] == visitor  # reloading does not reroll
    r = camp.call("POST", "/greet", {"key": visitor["key"]})
    assert r["result"]["creature"] == visitor["creature"]
    before = (r["state"]["xp"], r["state"]["coins"])
    again = camp.call("POST", "/greet", {"key": visitor["key"]})
    assert (again["state"]["xp"], again["state"]["coins"]) == before
    camp.call("POST", "/greet", {"key": again["state"]["visitor"]["key"]})
    assert camp.state()["visitor"] is None  # evening guest is not here at 12:30
    camp.later(hours=6)
    assert camp.state()["visitor"] is not None


def test_cannot_greet_tomorrow(camp):
    camp.start()
    assert camp.call("POST", "/greet", {"key": "visit:2026-06-11:0"}, ok=False).status_code == 409


def test_aurora_odds_match_what_is_published():
    hits = sum(rules.rng("sim", i).random() < rules.AURORA_ODDS for i in range(20_000))
    assert hits / 20_000 == pytest.approx(rules.AURORA_ODDS, abs=0.006)


# ---------- gathering ----------

def test_gathering_is_capped_and_pays_once(camp):
    camp.start()
    camp.later(hours=1)
    assert camp.state()["gather"]["ready"] == 0
    camp.later(hours=11)
    twelve = camp.state()["gather"]["ready"]
    camp.later(days=30)
    assert camp.state()["gather"]["ready"] == twelve > 0
    r = camp.call("POST", "/gather")
    assert sum(r["result"]["items"].values()) == twelve
    assert camp.call("POST", "/gather")["result"]["items"] == {}


def test_clock_going_backwards_gives_nothing(camp):
    camp.start()
    camp.later(hours=-48)
    assert camp.state()["gather"]["ready"] == 0


def test_bag_never_overflows(camp):
    camp.start()
    camp.cheat(items={"apple": rules.BAG_CAPACITY - 10})
    camp.later(hours=12)
    camp.call("POST", "/gather")
    assert sum(camp.state()["items"].values()) <= rules.BAG_CAPACITY


# ---------- being away ----------

def test_a_month_away_costs_nothing(camp):
    camp.start()
    camp.cheat(friendship={"mosslet": 40})
    before = camp.state()
    camp.later(days=30)
    after = camp.state()
    assert after["creatures"] == before["creatures"]
    assert (after["xp"], after["coins"]) == (before["xp"], before["coins"])


# ---------- friendship ----------

def test_petting_is_limited_per_friend_but_never_refused(camp):
    camp.start()
    for _ in range(6):
        r = camp.call("POST", "/creatures/mosslet/pet")
    me = next(c for c in r["state"]["creatures"] if c["id"] == "mosslet")
    assert me["friendship"] == rules.PETS_PER_CREATURE_PER_DAY * rules.FRIENDSHIP["pet"]


# ---------- treats, moments, energy and gifts ----------

def test_treats_use_the_bag_and_a_full_friend_takes_nothing(camp):
    camp.start()
    camp.cheat(items={"strawberry": 5, "oats": 2})
    give = lambda item: camp.call("POST", "/creatures/mosslet/treat", {"item": item})  # noqa: E731
    loved, plain = give("strawberry"), give("oats")
    assert loved["result"]["friendship"] > plain["result"]["friendship"] > 0
    give("strawberry")
    before = camp.state()["items"]
    assert give("strawberry")["result"]["full"] is True
    assert camp.state()["items"] == before
    assert camp.call("POST", "/creatures/mosslet/treat", {"item": "seaweed"}, ok=False).status_code == 200  # still full
    assert camp.call("POST", "/creatures/chiguilo/treat", {"item": "seaweed"}, ok=False).status_code == 409


def test_the_first_hello_of_the_day_can_reveal_a_moment(camp):
    camp.start()
    first = camp.call("POST", "/creatures/mosslet/pet")
    seen = first["state"]["album"]["seen"]
    assert first["result"]["moment"] in content.CREATURES["mosslet"]["behaviors"]
    assert camp.call("POST", "/creatures/mosslet/pet")["state"]["album"]["seen"] == seen
    for _ in range(60):
        camp.later(days=1)
        camp.call("POST", "/creatures/mosslet/pet")
    got = {k for k in camp.state()["behaviors"] if k.startswith("mosslet:")}
    assert len(got) == len(content.CREATURES["mosslet"]["behaviors"])


def test_camp_energy_follows_the_week_and_ignores_what_was_eaten(camp):
    camp.start()
    log_meal(camp, kcal=1, grams=1)
    small = camp.state()["week"]["energy"]
    log_meal(camp, kcal=900, grams=3000)
    assert camp.state()["week"]["energy"] == 2 * small > 0
    assert sum(camp.state()["week"]["days"]) == 2 * small
    request = camp.state()["week"]["request"]
    camp.later(days=1)
    assert camp.state()["week"]["request"] == request
    camp.later(days=7)
    assert camp.state()["week"]["energy"] == 0


def test_gifts_pay_once_and_wait_one_more_week(camp):
    camp.start()
    camp.cheat(xp=150)  # 1500 energy: two gifts
    coins = camp.state()["coins"]
    owed = sum(c for need, c in rules.CAMP_RANKS if need <= 1500)
    camp.later(days=7)
    assert len(camp.state()["week"]["late"]) == 2
    r = camp.call("POST", "/gifts")
    assert r["result"]["coins"] == owed and r["state"]["coins"] == coins + owed
    assert r["state"]["week"]["late"] == []
    assert camp.call("POST", "/gifts")["result"]["coins"] == 0
    assert (r["state"]["xp"], r["state"]["coins"]) == camp.ledger()


def test_the_weekly_request_pays_more_than_an_ordinary_dish(camp):
    camp.start()
    asked = camp.state()["week"]["request"]
    dish = next(r for r in content.RECIPES.values() if r["level"] == 1 and r["course"] == asked)
    camp.cheat(items={k: 9 for k in dish["ingredients"]})
    cook = lambda: camp.call(  # noqa: E731
        "POST", "/cook", {"recipe": dish["id"], "creature": "chiguilo", "request_id": rid()})["result"]
    assert cook()["is_new"] is True
    again = cook()
    assert again["asked"] is True and (again["xp"], again["coins"]) == rules.REWARDS["cook_request"]


# ---------- cooking ----------

def test_cooking_uses_ingredients_and_never_touches_the_diary(camp):
    camp.start()
    body = {"recipe": "berry_oats", "creature": "chiguilo", "request_id": rid()}
    r = camp.call("POST", "/cook", body)
    assert r["state"]["items"] == {"strawberry": 1, "oats": 1, "milk": 1}
    repeat = camp.call("POST", "/cook", body)  # lost response, same request
    assert repeat["state"]["items"] == r["state"]["items"] and repeat["state"]["xp"] == r["state"]["xp"]
    assert camp.http.get("/api/diary/2026-06-10").json()["totals"]["kcal"] == 0


def test_a_failed_dish_uses_nothing(camp):
    camp.start()
    before = camp.state()["items"]
    r = camp.call("POST", "/cook", {"recipe": "garden_soup", "creature": "chiguilo", "request_id": rid()}, ok=False)
    assert r.status_code == 409 and camp.state()["items"] == before
    camp.cheat(items={"carrot": 5})  # still missing potato and herbs
    camp.call("POST", "/cook", {"recipe": "garden_soup", "creature": "chiguilo", "request_id": rid()}, ok=False)
    assert camp.state()["items"]["carrot"] == 5


def test_every_dish_keyword_leads_to_a_dish():
    assert service.dish_for("Grilled chicken with rice") == "tropical_rice"
    assert service.dish_for("Café con leche") in ("sunrise_coffee", "mango_smoothie")
    assert service.dish_for("zzz") == "garden_soup"


# ---------- evolving ----------

def test_evolution_needs_trust_level_and_an_item(camp):
    camp.start()
    evolve = lambda ok=True: camp.call("POST", "/creatures/mosslet/evolve", {"to": "bramblo"}, ok=ok)  # noqa: E731
    assert evolve(False).status_code == 409
    camp.cheat(xp=rules.xp_for_level(3), friendship={"mosslet": 45})
    assert evolve(False).status_code == 409
    camp.cheat(items={"growth_bloom": 1})
    r = evolve()
    me = next(c for c in r["state"]["creatures"] if c["id"] == "mosslet")
    assert me["form"] == "bramblo" and "bramblo" in r["state"]["dex"]
    assert evolve()["result"]["repeat"] is True
    camp.call("PATCH", "/creatures/mosslet", {"look": "mosslet"})  # keep the old look
    assert camp.call("PATCH", "/creatures/mosslet", {"look": "grovemoss"}, ok=False).status_code == 409


# ---------- shop and decor ----------

def test_shop_never_goes_negative_or_charges_twice(camp):
    camp.start()
    body = {"item": "tent", "request_id": rid()}
    assert camp.call("POST", "/buy", body)["state"]["coins"] == 20
    assert camp.call("POST", "/buy", {**body, "request_id": rid()})["state"]["coins"] == 20
    assert camp.call("POST", "/buy", {"item": "bench", "request_id": rid()}, ok=False).status_code == 409
    assert camp.state()["coins"] == 20


def test_a_decoration_stands_in_one_place(camp):
    camp.start()
    assert camp.call("PUT", "/decor", {"slot": 0, "item": "tent"}, ok=False).status_code == 409
    camp.call("POST", "/buy", {"item": "tent", "request_id": rid()})
    camp.call("PUT", "/decor", {"slot": 0, "item": "tent"})
    s = camp.call("PUT", "/decor", {"slot": 3, "item": "tent"})["state"]
    assert s["placed"] == [{"habitat": "meadow", "slot": 3, "item": "tent"}]
    assert camp.call("PUT", "/decor", {"slot": 3, "item": None})["state"]["placed"] == []
    assert camp.call("PUT", "/decor", {"slot": 19, "item": "tent"}, ok=False).status_code == 422


def test_accessories_must_be_owned(camp):
    camp.start()
    assert camp.call("PATCH", "/creatures/mosslet", {"accessory": "bow"}, ok=False).status_code == 409
    camp.call("POST", "/buy", {"item": "bow", "request_id": rid()})
    camp.call("PATCH", "/creatures/mosslet", {"accessory": "bow"})
    camp.call("PATCH", "/creatures/mosslet", {"accessory": ""})


# ---------- habitats ----------

def test_habitats_open_with_progress(camp):
    camp.start()
    assert camp.call("POST", "/travel", {"habitat": "bay"}, ok=False).status_code == 409
    camp.cheat(xp=rules.xp_for_level(3))
    with player(camp.uid) as p:
        for cid in ("toastle", "plipkin"):
            p.meet(cid)
    assert camp.call("POST", "/travel", {"habitat": "bay"})["state"]["habitat"] == "bay"
    for _ in range(3):  # commuting back and forth is not a job
        camp.call("POST", "/travel", {"habitat": "meadow"})
        s = camp.call("POST", "/travel", {"habitat": "bay"})["state"]
    assert s["coins"] == 60 + rules.REWARDS["travel_new"][1]


# ---------- quests and minigames ----------

def test_quests_pay_once_and_only_when_done(camp):
    camp.start()
    quest = next(q for q in camp.state()["quests"] if content.QUESTS[q["id"]]["period"] == "daily")
    assert camp.call("POST", f"/quests/{quest['id']}/claim", ok=False).status_code == 409
    with player(camp.uid) as p:
        for i in range(content.QUESTS[quest["id"]]["target"]):
            p.record(f"t{i}", content.QUESTS[quest["id"]]["kind"])
    once = camp.call("POST", f"/quests/{quest['id']}/claim")["state"]
    assert once["coins"] == 60 + content.QUESTS[quest["id"]]["coins"]
    assert camp.call("POST", f"/quests/{quest['id']}/claim")["state"]["coins"] == once["coins"]


def test_minigame_score_cannot_buy_anything(camp):
    camp.start()
    pay = [camp.call("POST", "/minigame", {"game": "berry_catch", "score": s, "request_id": rid()})["result"]["coins"]
           for s in (0, 100_000, 5, 5, 5, 5)]
    assert pay == [5, 5, 5, 5, 0, 0]


# ---------- integrity ----------

def test_balances_equal_the_ledger(camp):
    camp.start()
    camp.call("POST", "/buy", {"item": "bow", "request_id": rid()})
    log_meal(camp)
    camp.call("POST", "/creatures/chiguilo/pet")
    s = camp.state()
    assert (s["xp"], s["coins"]) == camp.ledger()


def test_simultaneous_taps_pay_once(camp):
    camp.start()
    key = camp.state()["visitor"]["key"]
    body = {"item": "flowerpot", "request_id": rid()}
    with ThreadPoolExecutor(6) as pool:
        greets = list(pool.map(lambda _: camp.call("POST", "/greet", {"key": key}, ok=False).status_code, range(6)))
        list(pool.map(lambda _: camp.call("POST", "/buy", body, ok=False), range(6)))
    assert set(greets) == {200}
    s = camp.state()
    assert s["coins"] == 60 + 20 - 15 and (s["xp"], s["coins"]) == camp.ledger()


def test_players_cannot_see_or_touch_each_other(camp, monkeypatch):
    camp.start()
    entry = log_meal(camp)
    other = Camp(monkeypatch)
    other.start("plipkin")
    assert other.call("POST", "/creatures/mosslet/pet", ok=False).status_code == 404
    assert other.call("POST", "/share-meal", {"entry_id": entry, "creature": "plipkin"}, ok=False).status_code == 404


def test_reset_forgets_the_game_but_keeps_the_diary(camp):
    camp.start()
    log_meal(camp)
    camp.call("DELETE", "")
    assert camp.state() == {"started": False}
    assert camp.http.get("/api/diary/2026-06-10").json()["totals"]["kcal"] == 100


def test_preferences_round_trip(camp):
    assert camp.http.get("/api/me").json()["profile"]["prefs"]["game"] is True
    camp.http.put("/api/me", json={"prefs": {"game": False}})
    prefs = camp.http.put("/api/me", json={"prefs": {"hide_calories": True}}).json()["profile"]["prefs"]
    assert prefs == {"game": False, "quests": True, "hide_calories": True, "hide_targets": False}


@given(st.integers(0, 10**6))
def test_levels_and_xp_agree(xp):
    level = rules.level_for_xp(xp)
    assert rules.xp_for_level(level) <= xp
    assert level == rules.MAX_LEVEL or xp < rules.xp_for_level(level + 1)
