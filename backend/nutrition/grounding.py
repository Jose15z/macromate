"""Turn a vision model's guess into traceable nutrition values.

The model says what the food is and roughly how much there is. Nutrients
come from our Colombian list or from USDA when the name matches; otherwise the model's own figures are
kept and labelled `ai_estimate`. Portion size is always an estimate and is
returned with a range.
"""

from nutrition.consistency import MAX_KCAL_100G, atwater_kcal
from nutrition.local_foods import find
from nutrition.reference import match

# A reference that disagrees with the model by more than this factor is
# more likely a wrong match ("lemon" -> lemon grass) than a wrong model.
MAX_DISAGREEMENT = 1.75
DEFAULT_PORTION_SPREAD = 0.30
MAX_PORTION_G = 5000


def _agrees(reference_kcal: float, model_kcal: float) -> bool:
    low, high = sorted((reference_kcal + 15, model_kcal + 15))  # +15: tolerate near-zero foods
    return high / low <= MAX_DISAGREEMENT


def ground_food(food: dict) -> dict | None:
    """Return `food` with sourced values, or None if it is unusable."""
    out = dict(food)
    grams = min(float(out["estimated_grams"]), MAX_PORTION_G)
    out["estimated_grams"] = grams

    low, high = out.get("grams_low"), out.get("grams_high")
    if not (low and high and 0 < low <= grams <= high):
        low = grams * (1 - DEFAULT_PORTION_SPREAD)
        high = grams * (1 + DEFAULT_PORTION_SPREAD)
    out["grams_low"], out["grams_high"] = round(low), round(min(high, MAX_PORTION_G))

    for name in (out["name"], out.get("reference_name")):
        local = find(name or "")
        if local and _agrees(local.kcal, out["kcal_100g"]):
            values = local.nutrition()
            out.update({k: values[k] for k in ("kcal_100g", "protein_100g", "carbs_100g", "fat_100g", "fiber_100g")})
            out.update(
                source="recipe" if local.is_recipe else "usda",
                source_name=local.usda_name or local.es, source_id=local.usda_id,
                portions=local.portion_list(),
            )
            return out

    ref = match(out.get("reference_name") or out["name"])
    if ref and _agrees(ref.kcal, out["kcal_100g"]):
        out.update(
            kcal_100g=ref.kcal, protein_100g=ref.protein, carbs_100g=ref.carbs, fat_100g=ref.fat,
            fiber_100g=ref.fiber, source="usda", source_name=ref.description, source_id=ref.fdc_id,
        )
        return out

    macros = (out["protein_100g"], out["carbs_100g"], out["fat_100g"])
    if out["kcal_100g"] > MAX_KCAL_100G or sum(macros) > 105:
        return None  # physically impossible and nothing published to fall back on
    out.update(fiber_100g=None, source="ai_estimate", source_name="", source_id=None)
    expected = atwater_kcal(*macros)
    if abs(expected - out["kcal_100g"]) > max(60, 0.35 * max(expected, out["kcal_100g"])):
        out["confidence"] = min(out["confidence"], 0.4)  # its own numbers disagree
    return out
