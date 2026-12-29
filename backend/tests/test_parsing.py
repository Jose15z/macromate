"""clean_foods / parse_foods_json: repair what vision models actually send."""

import json

import pytest

from conftest import APPLE
from recognition import clean_foods, parse_foods_json


def test_valid_item_passes_through_unchanged():
    [food] = clean_foods([APPLE])
    assert food.model_dump(include=set(APPLE)) == {k: float(v) if k != "name" else v for k, v in APPLE.items()}


@pytest.mark.parametrize("raw,expected", [(85, 0.85), (100, 1.0), ("90%", 0.9), (1.7e3, 1.0), (-0.2, 0.0)])
def test_confidence_is_normalised_to_0_1(raw, expected):
    [food] = clean_foods([{**APPLE, "confidence": raw}])
    assert food.confidence == pytest.approx(expected)


def test_missing_confidence_defaults_to_half():
    item = {k: v for k, v in APPLE.items() if k != "confidence"}
    assert clean_foods([item])[0].confidence == 0.5


@pytest.mark.parametrize("grams", [None, 0, -50, "abc", "nan"])
def test_unusable_portion_defaults_to_100g(grams):
    assert clean_foods([{**APPLE, "estimated_grams": grams}])[0].estimated_grams == 100.0


def test_numbers_as_strings_with_units_and_commas():
    item = {**APPLE, "estimated_grams": "150 g", "kcal_100g": "52 kcal", "fat_100g": "0,2"}
    food = clean_foods([item])[0]
    assert (food.estimated_grams, food.kcal_100g, food.fat_100g) == (150.0, 52.0, 0.2)


def test_missing_macros_become_zero_and_negatives_are_clamped():
    item = {"name": "Black coffee", "estimated_grams": 240, "kcal_100g": 2, "fat_100g": -1}
    food = clean_foods([item])[0]
    assert (food.protein_100g, food.carbs_100g, food.fat_100g) == (0.0, 0.0, 0.0)


@pytest.mark.parametrize(
    "item",
    [
        {**APPLE, "name": ""},
        {**APPLE, "name": "   "},
        {**APPLE, "name": None},
        {k: v for k, v in APPLE.items() if k != "kcal_100g"},
        {**APPLE, "kcal_100g": True},
        "Apple",
        None,
        42,
    ],
)
def test_unusable_items_are_skipped(item):
    assert clean_foods([item, APPLE]) and len(clean_foods([item])) == 0


def test_long_names_are_truncated():
    assert len(clean_foods([{**APPLE, "name": "x" * 500}])[0].name) == 120


def test_not_a_list_yields_nothing():
    assert clean_foods({"foods": []}) == [] and clean_foods(None) == []


@pytest.mark.parametrize(
    "text",
    [
        json.dumps({"foods": [APPLE]}),
        json.dumps([APPLE]),
        "```json\n" + json.dumps({"foods": [APPLE]}) + "\n```",
        "  \n" + json.dumps({"foods": [APPLE]}) + "\n",
    ],
)
def test_json_variants_parse(text):
    assert [f.name for f in parse_foods_json(text)] == ["Apple"]


@pytest.mark.parametrize("text", ["", "not json", "{\"foods\": [", "42", "\"Apple\""])
def test_non_json_returns_none(text):
    assert parse_foods_json(text) is None


def test_object_without_foods_key_is_empty_not_error():
    assert parse_foods_json("{}") == []
