"""Loads and validates the declarative game content in game/content/.

To add a creature, habitat, recipe or quest, add JSON; no engine code
changes. Broken references fail at import, not in front of a player.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "content"


def _load(name: str):
    return json.loads((ROOT / f"{name}.json").read_text(encoding="utf-8"))


def _by_id(rows: list[dict]) -> dict[str, dict]:
    out = {r["id"]: r for r in rows}
    if len(out) != len(rows):
        raise ValueError("duplicate id in game content")
    return out


CREATURES = _by_id(
    [json.loads(p.read_text(encoding="utf-8")) for p in sorted((ROOT / "creatures").glob("*.json"))]
)
INGREDIENTS = _by_id(_load("ingredients"))
HABITATS = _by_id(_load("habitats"))
BEHAVIORS = _by_id(_load("behaviors"))
RECIPES = _by_id(_load("recipes"))
QUESTS = _by_id(_load("quests"))
ACHIEVEMENTS = _by_id(_load("achievements"))
LESSONS = _by_id(_load("lessons"))
_shop = _load("shop")
DECORATIONS = _by_id(_shop["decorations"])
ACCESSORIES = _by_id(_shop["accessories"])
ITEMS = _by_id(_shop["items"])

STARTERS = [c["id"] for c in CREATURES.values() if c["starter"]]
WILD = [c for c in CREATURES.values() if c["wild"]]
COMPANION = "chiguilo"
# What the camp may ask for in a week: courses a new player can already cook.
REQUESTS = sorted({r["course"] for r in RECIPES.values() if r["level"] == 1})
# Every (form, behaviour) pair that can be collected in the album.
MOMENTS = sum(len(c["behaviors"]) for c in CREATURES.values())


def _validate():
    for c in CREATURES.values():
        assert set(c["habitats"]) <= set(HABITATS), c["id"]
        assert set(c["behaviors"]) <= set(BEHAVIORS), c["id"]
        assert c["loves"] in INGREDIENTS, c["id"]
        for e in c["evolves"]:
            assert e["to"] in CREATURES and e["item"] in ITEMS, c["id"]
    for h in HABITATS.values():
        assert set(h["ingredients"]) <= set(INGREDIENTS), h["id"]
    for r in RECIPES.values():
        assert set(r["ingredients"]) <= set(INGREDIENTS), r["id"]
    for d in DECORATIONS.values():
        assert d["habitat"] is None or d["habitat"] in HABITATS, d["id"]


_validate()


def catalog() -> dict:
    return {
        "creatures": list(CREATURES.values()),
        "ingredients": list(INGREDIENTS.values()),
        "habitats": list(HABITATS.values()),
        "behaviors": list(BEHAVIORS.values()),
        "recipes": [{k: v for k, v in r.items() if k != "keywords"} for r in RECIPES.values()],
        "decorations": list(DECORATIONS.values()),
        "accessories": list(ACCESSORIES.values()),
        "items": list(ITEMS.values()),
        "quests": list(QUESTS.values()),
        "achievements": list(ACHIEVEMENTS.values()),
        "lessons": list(LESSONS.values()),
    }
