"""Colombian foods and dishes, searchable in Spanish and English.

backend/data/colombia.json holds no nutrition values. Single foods point to a
USDA entry. Dishes are our own typical recipes: raw grams per ingredient and
the weight of the finished dish. Values are computed from USDA here, so they
can always be traced, and they are estimates: every kitchen cooks differently.

The ICBF tables are not used as a source, because they are not openly
licensed.
"""

import json
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from nutrition.reference import by_id

DATA = Path(__file__).resolve().parent.parent / "data" / "colombia.json"


@dataclass(frozen=True)
class LocalFood:
    id: str
    es: str
    en: str
    names: tuple[str, ...]  # normalised, for matching
    is_recipe: bool
    usda_id: int | None
    usda_name: str
    kcal: float
    protein: float
    carbs: float
    fat: float
    fiber: float | None
    sugar: float | None
    sodium_mg: float | None
    portions: tuple[tuple[str, float], ...]

    def name(self, lang: str) -> str:
        return self.es if lang == "es" else self.en

    def portion_list(self) -> list[dict]:
        return [{"unit": unit, "grams": grams} for unit, grams in self.portions]

    def nutrition(self) -> dict:
        return {
            "kcal_100g": self.kcal, "protein_100g": self.protein, "carbs_100g": self.carbs,
            "fat_100g": self.fat, "fiber_100g": self.fiber, "sugar_100g": self.sugar,
            "sodium_100g": None if self.sodium_mg is None else round(self.sodium_mg / 1000, 4),
        }

    def as_dict(self, lang: str) -> dict:
        return {
            "ref_id": self.id, "name": self.name(lang), "is_recipe": self.is_recipe,
            "serving_size_g": self.portions[0][1], "portions": self.portion_list(), **self.nutrition(),
        }


def normalize(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode().lower()
    return " ".join(re.findall(r"[a-z0-9]+", plain))


def _from_recipe(recipe: dict, ingredients: dict) -> dict:
    parts = [(by_id(ingredients[key][0]), grams) for key, grams in recipe["items"].items()]

    def per_100g(field: str) -> float | None:
        values = [(getattr(ref, field), grams) for ref, grams in parts]
        if any(v is None for v, _ in values):
            return None  # one unknown ingredient makes the total unknown
        return round(sum(v * grams for v, grams in values) / recipe["cooked_g"], 2)

    return {
        **{f: per_100g(f) for f in ("kcal", "protein", "carbs", "fat", "fiber", "sugar")},
        "sodium_mg": None,  # salt is added to taste, so nobody knows
    }


@lru_cache(maxsize=1)
def catalog() -> dict[str, LocalFood]:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    out = {}
    for f in data["foods"]:
        recipe = f.get("recipe")
        if recipe:
            values, usda_id, usda_name = _from_recipe(recipe, data["ingredients"]), None, ""
        else:
            ref = by_id(f["usda"][0])
            usda_id, usda_name = ref.fdc_id, ref.description
            values = {k: getattr(ref, k) for k in ("kcal", "protein", "carbs", "fat", "fiber", "sugar", "sodium_mg")}
        names = tuple(dict.fromkeys(normalize(n) for n in (f["es"], f["en"], *f["also"])))
        out[f["id"]] = LocalFood(
            id=f["id"], es=f["es"], en=f["en"], names=names, is_recipe=bool(recipe),
            usda_id=usda_id, usda_name=usda_name, portions=tuple(f["portions"].items()), **values,
        )
    return out


def get(ref_id: str | None) -> LocalFood | None:
    return catalog().get(ref_id or "")


@lru_cache(maxsize=1)
def _by_name() -> dict[str, LocalFood]:
    return {name: food for food in catalog().values() for name in food.names}


def find(name: str) -> LocalFood | None:
    """The food with exactly this name, ignoring accents and case."""
    return _by_name().get(normalize(name))


def search(query: str, limit: int = 8) -> list[LocalFood]:
    """Every word typed must start a word of one of the food's names."""
    wanted = normalize(query).split()
    if not wanted:
        return []
    typed = " ".join(wanted)
    hits = []
    for order, food in enumerate(catalog().values()):
        best = None
        for name in food.names:
            words = name.split()
            if all(any(w.startswith(q) for w in words) for q in wanted):
                rank = (name != typed, not name.startswith(typed), len(words))
                best = rank if best is None else min(best, rank)
        if best:
            hits.append((best, order, food))
    return [food for _, _, food in sorted(hits, key=lambda h: h[:2])[:limit]]
