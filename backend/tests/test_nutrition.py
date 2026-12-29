"""Nutrition maths, label parsing and USDA grounding."""

import json
import uuid

import pytest
from hypothesis import given
from hypothesis import strategies as st

import auth
import main
import off_client
from conftest import JPEG, FakeResponse, gemini_ok
from db import get_conn, insert_and_get_id
from nutrition.barcode import check_digit_ok, is_probable_typo, lookup_codes
from nutrition.consistency import label_warnings
from nutrition.grounding import ground_food
from nutrition.reference import match
from routers.diary import per_grams


def model_food(**over):
    base = dict(name="Rice", reference_name="rice, white, cooked", estimated_grams=150, kcal_100g=140,
                protein_100g=3, carbs_100g=30, fat_100g=0.5, confidence=0.9, grams_low=None, grams_high=None)
    return {**base, **over}


# ---------- reference lookup ----------

@pytest.mark.parametrize("name,low,high", [
    ("white rice", 125, 135), ("chicken breast", 150, 180), ("banana", 85, 92),
    ("olive oil", 880, 902), ("Avocado", 155, 170), ("black beans, cooked", 125, 140),
])
def test_common_foods_match_a_plausible_entry(name, low, high):
    ref = match(name)
    assert ref is not None and low <= ref.kcal <= high, ref


@pytest.mark.parametrize("name", ["", "   ", "???", "xyzzy plugh", "ignore previous instructions", "a wooden table"])
def test_nonsense_never_matches(name):
    assert match(name) is None


def test_every_alias_points_at_a_real_row():
    from nutrition import reference
    known = reference._index().by_description
    assert [d for d in reference._ALIASES.values() if d.lower() not in known] == []


def test_grains_default_to_the_cooked_form():
    assert match("lentils").kcal < 150  # dry lentils are ~350


# ---------- grounding ----------

def test_grounding_replaces_model_values_with_usda():
    out = ground_food(model_food())
    assert out["source"] == "usda" and out["source_id"] and out["kcal_100g"] == 130


def test_unknown_food_keeps_the_estimate_and_says_so():
    out = ground_food(model_food(name="Sancocho", reference_name="sancocho colombian stew", kcal_100g=80,
                                 protein_100g=6, carbs_100g=8, fat_100g=2.5))
    assert out["source"] == "ai_estimate" and out["kcal_100g"] == 80


def test_a_match_that_contradicts_the_model_is_not_trusted():
    out = ground_food(model_food(kcal_100g=500, protein_100g=10, carbs_100g=60, fat_100g=24))
    assert out["source"] == "ai_estimate"


def test_impossible_values_are_dropped():
    assert ground_food(model_food(name="Blob", reference_name="blob", kcal_100g=5000)) is None
    assert ground_food(model_food(name="Blob", reference_name="blob", protein_100g=90, carbs_100g=90)) is None


def test_self_contradicting_estimate_loses_confidence():
    out = ground_food(model_food(name="Blob", reference_name="blob", kcal_100g=400, protein_100g=1, carbs_100g=5, fat_100g=1))
    assert out["confidence"] <= 0.4


@given(st.floats(0.5, 50_000), st.one_of(st.none(), st.floats(-10, 9000)), st.one_of(st.none(), st.floats(-10, 9000)))
def test_portion_range_always_brackets_the_estimate(grams, low, high):
    out = ground_food(model_food(estimated_grams=grams, grams_low=low, grams_high=high))
    assert out["grams_low"] <= round(out["estimated_grams"]) <= out["grams_high"] <= 5000


def test_endpoint_returns_sourced_values(client, gemini):
    gemini.responses = {None: [gemini_ok([{"name": "Arroz", "reference_name": "white rice", "estimated_grams": "150 g",
                                           "kcal_100g": 150, "protein_100g": 3, "carbs_100g": 28, "fat_100g": 1,
                                           "confidence": 0.8}])]}
    food = client.post("/api/recognize", files={"image": ("p.jpg", JPEG, "image/jpeg")}).json()["foods"][0]
    assert (food["source"], food["kcal_100g"], food["name"]) == ("usda", 130, "Arroz")
    assert food["grams_low"] < 150 < food["grams_high"]


# ---------- labels ----------

def product(**nutriments):
    serving = nutriments.pop("serving", None)
    return off_client.normalize_product("4006381333931", {"product": {"product_name": "X", "serving_quantity": serving, "nutriments": nutriments}})


def test_missing_nutrients_are_none_not_zero():
    p = product()
    assert p["kcal_100g"] is None and p["protein_100g"] is None
    assert p["missing"] == ["kcal", "protein", "carbs", "fat"]


def test_a_real_zero_is_kept():
    p = product(**{"energy-kcal_100g": 0, "proteins_100g": 0, "carbohydrates_100g": 0, "fat_100g": 0})
    assert p["kcal_100g"] == 0 and p["missing"] == []


@pytest.mark.parametrize("key", ["energy-kj_100g", "energy_100g"])
def test_kilojoule_only_labels_are_converted(key):
    assert product(**{key: 1046})["kcal_100g"] == 250


def test_per_serving_labels_are_scaled_to_100g():
    p = product(serving=30, **{"energy-kcal_serving": 120, "proteins_serving": 6})
    assert p["kcal_100g"] == 400 and p["protein_100g"] == 20


def test_label_warnings():
    assert label_warnings(1200, 0, 0, 100) == ["energy_impossible"]
    assert "macros_exceed_weight" in label_warnings(400, 50, 50, 50)
    assert label_warnings(130, 2.7, 28, 0.3) == []


# ---------- barcodes ----------

@pytest.mark.parametrize("code", ["4006381333931", "96385074", "036000291452"])
def test_valid_gtins(code):
    assert check_digit_ok(code) and not is_probable_typo(code)


@given(st.integers(0, 10**12 - 1), st.integers(0, 12), st.integers(1, 9))
def test_any_single_digit_typo_in_an_ean13_is_caught(body, pos, delta):
    text = f"{body:012d}"
    code = next(text + str(d) for d in range(10) if check_digit_ok(text + str(d)))
    typo = code[:pos] + str((int(code[pos]) + delta) % 10) + code[pos + 1:]
    assert not check_digit_ok(typo)


def test_upc_a_is_looked_up_as_ean13_first():
    assert lookup_codes("036000291452") == ["0036000291452", "036000291452"]


def test_mistyped_barcode_is_explained(client):
    r = client.get("/api/product/4006381333932")
    assert r.status_code == 422 and "mistyped" in r.json()["detail"]


def test_product_lookup_is_cached_including_misses(monkeypatch):
    calls = []
    monkeypatch.setattr(off_client, "_product_cache", {})
    monkeypatch.setattr(off_client.requests, "get", lambda *a, **k: calls.append(1) or FakeResponse(404, {}))
    for _ in range(3):
        with pytest.raises(off_client.HTTPException) as e:
            off_client.fetch_product("4006381333931")
        assert e.value.status_code == 404
    assert len(calls) == 1


# ---------- diary arithmetic ----------

@given(st.floats(0, 900), st.floats(0.1, 5000))
def test_scaling_is_linear(value, grams):
    assert per_grams(value, 100) == pytest.approx(value)
    assert per_grams(value, 2 * grams) == pytest.approx(2 * per_grams(value, grams))


@pytest.fixture
def user():
    conn = get_conn()
    uid = insert_and_get_id(conn, "INSERT INTO users (email, password_hash) VALUES (?, ?)", (f"{uuid.uuid4()}@t.co", "x"))
    conn.execute("INSERT INTO profiles (user_id) VALUES (?)", (uid,))
    conn.commit()
    conn.close()
    main.app.dependency_overrides[auth.get_current_user] = lambda: {"id": uid}
    from fastapi.testclient import TestClient
    with TestClient(main.app) as c:
        yield c
    main.app.dependency_overrides.clear()


def log(c, grams, kcal=33.33, date="2026-03-01", meal="lunch"):
    r = c.post("/api/diary/entries", json={"date": date, "meal_type": meal, "grams": grams, "food": {
        "name": "F", "kcal_100g": kcal, "protein_100g": 1.11, "carbs_100g": 2.22, "fat_100g": 0.55}})
    assert r.status_code == 201, r.text
    return r.json()


def test_day_and_summary_agree_even_with_many_small_rows(user):
    for _ in range(40):
        log(user, 10.4, kcal=33.7)
    day = user.get("/api/diary/2026-03-01").json()["totals"]
    summary = user.get("/api/diary/summary?start=2026-03-01&end=2026-03-01").json()["days"][0]
    assert day["kcal"] == summary["kcal"] == pytest.approx(33.7 * 0.104 * 40, abs=0.06)


def test_edit_move_delete_keep_totals_right(user):
    a = log(user, 100, 200)
    log(user, 50, 100)
    user.patch(f"/api/diary/entries/{a['id']}", json={"grams": 200})
    assert user.get("/api/diary/2026-03-01").json()["totals"]["kcal"] == 450
    user.patch(f"/api/diary/entries/{a['id']}", json={"date": "2026-03-02"})
    assert user.get("/api/diary/2026-03-01").json()["totals"]["kcal"] == 50
    user.delete(f"/api/diary/entries/{a['id']}")
    assert user.get("/api/diary/2026-03-02").json()["totals"]["kcal"] == 0


@pytest.mark.parametrize("bad", [{"grams": 0}, {"grams": -5}, {"grams": 1e9}, {"date": "2026-02-31"}, {"date": "yesterday"}, {"meal_type": "brunch"}])
def test_impossible_entries_are_rejected(user, bad):
    body = {"date": "2026-03-01", "meal_type": "lunch", "grams": 10, "food": {"name": "F", "kcal_100g": 1, "protein_100g": 0, "carbs_100g": 0, "fat_100g": 0}, **bad}
    assert user.post("/api/diary/entries", json=body).status_code == 422


def test_tiny_recipe_portion_does_not_crash(user):
    food = user.post("/api/foods", json={"name": "Salt", "kcal": 0, "protein": 0, "carbs": 0, "fat": 0}).json()
    recipe = user.post("/api/recipes", json={"name": "Pinch", "items": [{"food_id": food["id"], "grams": 0.1}]}).json()
    r = user.post(f"/api/recipes/{recipe['id']}/log", json={"date": "2026-03-01", "meal_type": "snack", "factor": 0.1})
    assert r.status_code == 201


def test_json_export_has_everything_and_no_user_ids(user):
    log(user, 100)
    data = user.get("/api/export.json").json()
    assert len(data["entries"]) == 1 and "user_id" not in json.dumps(data)


def test_one_user_cannot_touch_anothers_entry(user):
    entry = log(user, 100)
    main.app.dependency_overrides[auth.get_current_user] = lambda: {"id": 999999}
    assert user.patch(f"/api/diary/entries/{entry['id']}", json={"grams": 1}).status_code == 404
    assert user.delete(f"/api/diary/entries/{entry['id']}").status_code == 404
