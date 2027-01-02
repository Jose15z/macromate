"""Colombian foods: sources, arithmetic, search, photos and the diary."""

import json
import uuid

import pytest

import main
from conftest import APPLE, JPEG, gemini_ok
from nutrition import local_foods
from nutrition.grounding import ground_food
from nutrition.reference import by_id, match

DATA = json.loads(local_foods.DATA.read_text(encoding="utf-8"))
CATALOG = local_foods.catalog()


def test_every_value_can_be_traced_to_usda():
    for key, (fdc_id, description) in DATA["ingredients"].items():
        assert by_id(fdc_id).description == description, key
    for f in DATA["foods"]:
        assert ("usda" in f) != ("recipe" in f), f["id"]
        if "usda" in f:
            assert by_id(f["usda"][0]).description == f["usda"][1], f["id"]
    assert len(CATALOG) == len(DATA["foods"])


def test_no_name_means_two_foods():
    seen = {}
    for food in CATALOG.values():
        for name in food.names:
            assert seen.setdefault(name, food.id) == food.id, name


@pytest.mark.parametrize("food", CATALOG.values(), ids=lambda f: f.id)
def test_values_are_physically_possible(food):
    assert 0 <= food.kcal <= 900
    assert food.protein + food.carbs + food.fat <= 100.5
    if food.is_recipe:
        expected = 4 * food.protein + 4 * food.carbs + 9 * food.fat
        assert abs(expected - food.kcal) <= max(15, 0.12 * food.kcal)
        assert food.sodium_mg is None  # salt is unknown, never zero
    assert food.portions and all(3 <= g <= 900 for _, g in food.portions)


def test_recipe_arithmetic_by_hand():
    # 22 g of panela (380 kcal per 100 g) in a 250 g glass
    assert CATALOG["aguapanela"].kcal == round(380 * 22 / 250, 2)


@pytest.mark.parametrize("query,first", [
    ("arepa", "arepa"), ("frijoles", "frijoles"), ("FRÍJOLES", "frijoles"), ("sancocho", "sancocho-gallina"),
    ("pina", "pina"), ("Piña", "pina"), ("arroz con co", "arroz-coco"), ("empan", "empanada"),
    ("ripe plantain", "maduro-asado"), ("arroz", "arroz-blanco"), ("egg", None), ("huevo", None),
])
def test_search(query, first):
    found = [f.id for f in local_foods.search(query)]
    assert found and len(found) <= 8
    if first:
        assert found[0] == first


def test_search_ignores_what_it_does_not_know():
    assert local_foods.search("sushi") == [] and local_foods.search("!!") == []


def photo_food(**extra):
    return dict(APPLE, reference_name="", grams_low=None, grams_high=None, **extra)


def test_photo_uses_the_recipe_only_when_the_model_roughly_agrees():
    dish = {"name": "Ajiaco", "kcal_100g": 80, "estimated_grams": 480}
    out = ground_food({**photo_food(), **dish})
    assert out["source"] == "recipe" and out["kcal_100g"] == CATALOG["ajiaco"].kcal
    assert out["estimated_grams"] == 480 and out["portions"][0] == {"unit": "bowl", "grams": 500}
    far = ground_food({**photo_food(), **dish, "kcal_100g": 400})
    assert far["source"] == "ai_estimate" and "portions" not in far


def test_generic_english_names_still_use_usda():
    out = ground_food({**photo_food(), "name": "White rice", "reference_name": "white rice", "kcal_100g": 130})
    assert out["source"] == "usda" and out["source_id"] == match("white rice").fdc_id


def test_photo_answer_carries_portions(client, gemini):
    gemini.responses = {None: [gemini_ok([{**APPLE, "name": "Arepa", "kcal_100g": 190}])]}
    body = client.post("/api/recognize", files={"image": ("p.jpg", JPEG, "image/jpeg")}).json()
    (food,) = body["foods"]
    assert food["source"] == "recipe" and {"unit": "unit", "grams": 90} in food["portions"]


@pytest.fixture
def person():
    from fastapi.testclient import TestClient

    main.app.dependency_overrides.clear()
    with TestClient(main.app) as c:
        signed = c.post("/api/auth/register", json={
            "email": f"{uuid.uuid4()}@example.com", "password": "test-only-1", "display_name": "A"}).json()
        c.headers["Authorization"] = f"Bearer {signed['token']}"
        yield c


def log(c, ref_id="ajiaco", **extra):
    return c.post("/api/diary/entries", json={
        "date": "2027-01-01", "meal_type": "lunch", "grams": 500,
        "food": {"name": "Ajiaco", "kcal_100g": 1, "protein_100g": 1, "carbs_100g": 1, "fat_100g": 1, "ref_id": ref_id, **extra}})


def test_diary_uses_the_servers_values_and_reuses_the_food(person):
    first, second = log(person).json(), log(person).json()
    assert first["kcal"] == round(CATALOG["ajiaco"].kcal * 5, 1)
    assert first["food_id"] == second["food_id"]
    (saved,) = person.get("/api/foods").json()["foods"]
    assert saved["ref_id"] == "ajiaco" and saved["is_recipe"] and saved["portions"]
    assert saved["sodium_100g"] is None
    assert log(person, "no-such-food").status_code == 422


def test_editing_a_saved_dish_does_not_get_overwritten(person):
    first = log(person).json()
    person.put(f"/api/foods/{first['food_id']}", json={"kcal_100g": 90})
    assert log(person).json()["food_id"] != first["food_id"]
    day = person.get("/api/diary/2027-01-01").json()
    assert sorted(e["kcal"] for m in day["meals"] for e in m["entries"])[-1] == 450


def test_search_endpoint_speaks_both_languages(person):
    es = person.get("/api/foods/local", params={"q": "arepa", "lang": "es"}).json()["foods"][0]
    en = person.get("/api/foods/local", params={"q": "arepa", "lang": "en"}).json()["foods"][0]
    assert (es["name"], en["name"]) == ("Arepa de maíz blanca", "Arepa (white corn)")
    person.headers.pop("Authorization")
    assert person.get("/api/foods/local", params={"q": "arepa"}).status_code == 401
