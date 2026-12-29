"""Build backend/data/usda_sr_legacy.csv from the USDA SR Legacy release.

Values are copied, never estimated: a food missing calories or any of the
three macros is dropped, and missing fibre/sugar/sodium stay blank.
"""

import csv
import io
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "benchmarks" / ".cache" / "fdc" / "sr.zip"
OUT = ROOT / "backend" / "data" / "usda_sr_legacy.csv"
NUTRIENTS = {
    "1008": "kcal", "1003": "protein", "1005": "carbs", "1004": "fat",
    "1079": "fiber", "2000": "sugar", "1093": "sodium_mg",
}
SKIP_CATEGORIES = {"3"}  # baby foods


def rows(zf, name):
    member = next(n for n in zf.namelist() if n.endswith("/" + name))
    return csv.DictReader(io.TextIOWrapper(zf.open(member), encoding="utf-8"))


def main():
    with zipfile.ZipFile(ZIP) as zf:
        foods = {
            r["fdc_id"]: {"fdc_id": r["fdc_id"], "description": r["description"]}
            for r in rows(zf, "food.csv")
            if r["food_category_id"] not in SKIP_CATEGORIES
        }
        for r in rows(zf, "food_nutrient.csv"):
            key = NUTRIENTS.get(r["nutrient_id"])
            if key and r["fdc_id"] in foods:
                foods[r["fdc_id"]][key] = r["amount"]
    fields = ["fdc_id", "description", *NUTRIENTS.values()]
    kept = [f for f in foods.values() if all(f.get(k) not in (None, "") for k in ("kcal", "protein", "carbs", "fat"))]
    kept.sort(key=lambda f: f["description"])
    with OUT.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fields, restval="")
        writer.writeheader()
        writer.writerows(kept)
    print(f"{len(kept)} foods written, {len(foods) - len(kept)} dropped as incomplete")


if __name__ == "__main__":
    main()
