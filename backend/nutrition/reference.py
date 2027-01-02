"""Look up foods in the USDA SR Legacy table (public domain).

A vision model is good at naming food and poor at remembering exact
nutrient values, so after recognition its numbers are replaced by the
published ones whenever the name matches a USDA entry with enough
confidence. When it does not, `match()` returns None and the caller must
label the value as an estimate; nothing here guesses.
"""

import csv
import math
import re
import statistics
from collections import Counter, defaultdict
from dataclasses import dataclass, replace
from functools import lru_cache
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "usda_sr_legacy.csv"

# Below this score a match is not trusted (chosen on the development split,
# see benchmarks/README.md).
MIN_SCORE = 0.72

_STOP = {
    "with", "and", "or", "of", "the", "a", "in", "for", "all", "to", "from", "s",
    "food", "foods", "fresh", "plain", "type", "style", "slice", "sliced", "piece",
    "includes", "usda", "distribution", "program", "commercial", "varieties", "commercially",
    "prepared", "nfs", "ns", "as", "homemade", "small", "large", "medium", "chopped", "diced",
}
# everyday word -> the word USDA uses
_SYNONYMS = {
    "grilled": "broiled", "roast": "roasted", "steamed": "boiled", "baked": "baked",
    "fries": "french fried", "prawn": "shrimp", "aubergine": "eggplant", "courgette": "zucchini",
    "garbanzo": "chickpea", "yoghurt": "yogurt", "capsicum": "pepper", "maize": "corn",
    "scallion": "onion spring", "cilantro": "coriander", "arugula": "arugula", "steak": "beef steak",
    "hamburger": "beef ground", "bun": "roll", "oatmeal": "oat cooked", "soda": "carbonated beverage",
}
# Common names whose best generic USDA entry is a matter of convention.
_ALIASES = {
    "white rice": "Rice, white, long-grain, regular, enriched, cooked",
    "rice": "Rice, white, long-grain, regular, enriched, cooked",
    "cooked rice": "Rice, white, long-grain, regular, enriched, cooked",
    "brown rice": "Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)",
    "chicken": "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
    "chicken breast": "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
    "grilled chicken": "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
    "grilled chicken breast": "Chicken, broilers or fryers, breast, meat only, cooked, roasted",
    "egg": "Egg, whole, raw, fresh",
    "boiled egg": "Egg, whole, cooked, hard-boiled",
    "fried egg": "Egg, whole, cooked, fried",
    "scrambled eggs": "Egg, whole, cooked, scrambled",
    "pasta": "Pasta, cooked, enriched, without added salt",
    "spaghetti": "Pasta, cooked, enriched, without added salt",
    "olive oil": "Oil, olive, salad or cooking",
    "butter": "Butter, salted",
    "banana": "Bananas, raw",
    "almonds": "Nuts, almonds",
    "tofu": "Tofu, raw, firm, prepared with calcium sulfate",
    "vinegar": "Vinegar, distilled",
    "soy sauce": "Soy sauce made from soy and wheat (shoyu)",
    "sweet potato": "Sweet potato, cooked, baked in skin, flesh, without salt",
    "bell pepper": "Peppers, sweet, red, raw",
    "onion": "Onions, raw",
    "corn": "Corn, sweet, yellow, cooked, boiled, drained, without salt",
    "cabbage": "Cabbage, raw",
    "cherry tomato": "Tomatoes, red, ripe, raw, year round average",
    "tomato": "Tomatoes, red, ripe, raw, year round average",
    "mayonnaise": "Salad dressing, mayonnaise, regular",
    "grapes": "Grapes, red or green (European type, such as Thompson seedless), raw",
    "olives": "Olives, ripe, canned (small-extra large)",
    "cucumber": "Cucumber, with peel, raw",
    "carrot": "Carrots, raw",
    "lettuce": "Lettuce, green leaf, raw",
    "spinach": "Spinach, raw",
    "strawberries": "Strawberries, raw",
    "blueberries": "Blueberries, raw",
    "salsa": "Sauce, salsa, ready-to-serve",
    "black coffee": "Beverages, coffee, brewed, prepared with tap water",
    "coffee": "Beverages, coffee, brewed, prepared with tap water",
    "honey": "Honey",
    "plantain": "Plantains, yellow, raw",
    "fried plantain": "Plantains, green, fried",
    "white bread": "Bread, white, commercially prepared (includes soft bread crumbs)",
    "lemon": "Lemons, raw, without peel",
    "avocado": "Avocados, raw, all commercial varieties",
    "broccoli": "Broccoli, cooked, boiled, drained, without salt",
    "french fries": "Fast foods, potato, french fried in vegetable oil",
    "orange": "Oranges, raw, all commercial varieties",
    "milk": "Milk, whole, 3.25% milkfat, with added vitamin D",
    "whole milk": "Milk, whole, 3.25% milkfat, with added vitamin D",
    "salmon": "Fish, salmon, Atlantic, farmed, cooked, dry heat",
    "bacon": "Pork, cured, bacon, cooked, baked",
    "ground beef": "Beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled",
}
# States that change water content a lot. If the query does not mention one
# but the USDA entry does, the entry is probably the wrong form of the food.
_CONCENTRATED = {
    "dry", "dried", "dehydrated", "powder", "powdered", "uncooked", "freeze", "flour",
    "concentrate", "mix", "unprepared", "chip", "canned", "pickled", "candied", "juice", "baby",
    "babyfood", "infant", "skin", "seed", "peel", "leaf", "oil", "fried", "sauce", "soup", "sweetened",
}
# Words that turn a food into a different product ("caesar salad" is not
# "salad dressing, caesar"). Unrequested, they rule the entry out.
_OTHER_PRODUCT = {
    "dressing", "loaf", "dip", "spread", "bar", "cake", "pie", "extract", "relish", "bowl",
    "drink", "pickle", "leaf", "grass", "powder", "mix",
}

# Foods people photograph cooked. Dry grains and pulses hold roughly three
# times the calories per gram, so an unqualified name means the cooked form.
_USUALLY_COOKED = {
    "bean", "lentil", "chickpea", "barley", "millet", "quinoa", "bulgur", "couscous", "noodle",
    "pasta", "macaroni", "rice", "oat", "buckwheat", "pork", "beef", "chicken", "turkey", "lamb",
    "veal", "duck", "fish", "salmon", "tilapia", "cod", "tuna", "trout", "herring", "shrimp",
    "lobster", "crab", "octopus", "squid", "oyster", "mussel", "scallop", "halibut", "potato",
}
_STATES = {"raw", "cooked", "dry", "dried", "boiled", "broiled", "roasted", "fried", "baked", "canned", "smoked"}
_COOKED = {"cooked", "boiled", "broiled", "roasted", "baked"}

# Leading words that name a USDA group rather than the food ("Fish, tuna").
_GROUP_WORDS = {
    "fish", "crustacean", "mollusk", "nut", "seed", "spice", "cheese", "beverage", "alcoholic",
    "vegetable", "fast", "restaurant", "cereal", "candy", "leavening", "sweetener",
}

# When the near-ties for a name disagree this much on energy (interquartile
# range over median), the name is too vague to pin to one value.
MAX_SPREAD = 0.45


@dataclass(frozen=True)
class Reference:
    fdc_id: int
    description: str
    kcal: float
    protein: float
    carbs: float
    fat: float
    fiber: float | None
    sugar: float | None
    sodium_mg: float | None
    score: float = 1.0


def _stem(word: str) -> str:
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 4 and word.endswith(("oes", "shes", "ches", "sses")):
        return word[:-2]
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def _words(text: str) -> list[str]:
    out = []
    for raw in re.findall(r"[a-z]+", text.lower()):
        for word in _SYNONYMS.get(raw, _SYNONYMS.get(_stem(raw), raw)).split():
            if word not in _STOP:
                out.append(_stem(word))
    return out


def _opt(value: str) -> float | None:
    return float(value) if value not in ("", None) else None


class _Index:
    def __init__(self):
        self.rows: list[Reference] = []
        self.tokens: list[list[str]] = []
        self.postings: dict[str, list[int]] = defaultdict(list)
        self.by_description: dict[str, int] = {}
        self.by_id: dict[int, int] = {}
        self.brands: list[set[str]] = []
        with DATA.open(encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                i = len(self.rows)
                self.rows.append(
                    Reference(
                        int(r["fdc_id"]), r["description"], float(r["kcal"]), float(r["protein"]),
                        float(r["carbs"]), float(r["fat"]), _opt(r["fiber"]), _opt(r["sugar"]),
                        _opt(r["sodium_mg"]),
                    )
                )
                words = _words(r["description"])
                self.tokens.append(words)
                # USDA writes brand names in capitals ("CAMPBELL'S")
                self.brands.append(
                    {_stem(b.lower()) for b in re.findall(r"\b[A-Z][A-Z'&]{3,}\b", r["description"])}
                )
                self.by_description[r["description"].lower()] = i
                self.by_id[int(r["fdc_id"])] = i
                for w in set(words):
                    self.postings[w].append(i)
        df = Counter({w: len(ids) for w, ids in self.postings.items()})
        n = len(self.rows)
        self.idf = {w: math.log(1 + n / c) for w, c in df.items()}
        self.unknown_idf = math.log(1 + n)


@lru_cache(maxsize=1)
def _index() -> _Index:
    return _Index()


def by_id(fdc_id: int) -> Reference:
    ix = _index()
    return ix.rows[ix.by_id[fdc_id]]


def _score(ix: _Index, query: list[str], i: int, want_cooked: bool) -> float:
    words = ix.tokens[i]
    have = set(words)
    total = sum(ix.idf.get(w, ix.unknown_idf) for w in query)
    recall = sum(ix.idf[w] for w in query if w in have) / total
    extra = [w for w in have if w not in query]
    # long descriptions are normal; only lightly prefer the simpler entry
    score = recall - 0.012 * len(extra)
    head = [w for w in words if w not in _GROUP_WORDS][:2] or words[:1]
    if words and (words[0] in query or head[0] in query):
        score += 0.08  # the entry is *about* the food, not merely containing it
    elif not set(head) & set(query):
        score -= 0.30
    else:
        score -= 0.10
    # USDA files every pulse under "mature seeds"; that is not a warning sign
    unwanted = _CONCENTRATED.intersection(extra) - ({"seed"} if want_cooked else set())
    score -= 0.15 * len(unwanted)
    if _OTHER_PRODUCT.intersection(extra):
        score -= 0.45
    if ix.brands[i] and not ix.brands[i].intersection(query):
        score -= 0.12
    if want_cooked:
        score += 0.10 if have & _COOKED else -0.10
    elif "raw" in have and "raw" not in query:
        score += 0.02
    return score


@lru_cache(maxsize=4096)
def match(name: str) -> Reference | None:
    """Best USDA entry for a food name in English, or None if unsure."""
    ix = _index()
    plain = " ".join((name or "").lower().replace(",", " ").split())
    alias = _ALIASES.get(plain) or _ALIASES.get(plain + "s") or _ALIASES.get(re.sub(r"(?<=o)es$|s$", "", plain))
    if alias:
        return ix.rows[ix.by_description[alias.lower()]]
    exact = ix.by_description.get((name or "").strip().lower())
    if exact is not None:
        return ix.rows[exact]

    query = list(dict.fromkeys(_words(plain)))
    if not query:
        return None
    want_cooked = bool(_USUALLY_COOKED.intersection(query)) and not _STATES.intersection(query)
    candidates = {i for w in query for i in ix.postings.get(w, ())}
    scored = sorted(((_score(ix, query, i, want_cooked), -i) for i in candidates), reverse=True)
    if not scored or scored[0][0] < MIN_SCORE:
        return None
    best_score, best = scored[0][0], -scored[0][1]

    ties = [ix.rows[-j].kcal for s, j in scored[:40] if s >= best_score - 0.05]
    if len(ties) >= 4:
        q1, median, q3 = statistics.quantiles(ties, n=4)
        if median > 0 and (q3 - q1) / median > MAX_SPREAD:
            return None  # too vague to name one entry
        # of equally good entries take the most typical, not the first listed
        near = [-j for s, j in scored[:40] if s >= best_score - 0.05]
        best = min(near, key=lambda i: (abs(ix.rows[i].kcal - median), i))
    return replace(ix.rows[best], score=round(min(1.0, best_score), 3))
