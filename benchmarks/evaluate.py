"""Macro Garden nutrition benchmark.

  python benchmarks/evaluate.py                 offline stages, free, seconds
  python benchmarks/evaluate.py --live 20       also send 20 test photos to the
                                                configured vision model (uses quota)

Offline it measures the parts that do not need a model: USDA lookup on
weighed ingredients, label parsing, and rejection of nonsense. Only --live
measures what users feel most, naming food and judging portions, and it
scores the same model answers twice: raw (before) and grounded (after).
"""

import argparse
import json
import math
import random
import statistics as st
import sys
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "backend"))

from nutrition.reference import match  # noqa: E402
from off_client import normalize_product  # noqa: E402

NUTRIENTS = ["kcal", "protein", "carbs", "fat"]
NEAR_ZERO = {"kcal": 20, "protein": 2, "carbs": 2, "fat": 2, "grams": 5}
MARGINS = (5, 10, 15, 20, 30)


def bootstrap_ci(values, fn=st.mean, rounds=1000):
    if len(values) < 5:
        return None
    rng = random.Random(7)
    stats = sorted(fn(rng.choices(values, k=len(values))) for _ in range(rounds))
    return [round(stats[int(0.025 * rounds)], 2), round(stats[int(0.975 * rounds)], 2)]


def error_metrics(pairs, key):
    """pairs: (truth, predicted). Percentage metrics skip near-zero truths,
    where a 0.2 g miss would read as 400 %."""
    if not pairs:
        return None
    diffs = [p - t for t, p in pairs]
    absolute = [abs(d) for d in diffs]
    pct = [100 * abs(p - t) / t for t, p in pairs if t >= NEAR_ZERO[key]]
    out = {
        "n": len(pairs), "mae": round(st.mean(absolute), 2), "mae_ci95": bootstrap_ci(absolute),
        "median_ae": round(st.median(absolute), 2), "rmse": round(math.sqrt(st.mean(d * d for d in diffs)), 2),
        "bias": round(st.mean(diffs), 2),
        "wape_pct": round(100 * sum(absolute) / max(1e-9, sum(t for t, _ in pairs)), 1),
        "n_pct": len(pct),
    }
    if pct:
        out |= {"mape_pct": round(st.mean(pct), 1), "median_ape_pct": round(st.median(pct), 1),
                "within_pct": {str(m): round(100 * sum(x <= m for x in pct) / len(pct), 1) for m in MARGINS}}
    return out


def reference_stage(cases):
    """Names and grams given; only the nutrient lookup can be wrong."""
    seen, found, grams_all, grams_found = 0, 0, 0.0, 0.0
    dish_pairs = {n: [] for n in NUTRIENTS}
    for case in cases:
        total, complete = dict.fromkeys(NUTRIENTS, 0.0), True
        for item in case["foods"]:
            ref = match(item["name"])
            seen += 1
            grams_all += item["grams"]
            if ref is None:
                complete = False
                continue
            found += 1
            grams_found += item["grams"]
            for n in NUTRIENTS:
                total[n] += getattr(ref, n) * item["grams"] / 100
        if complete:
            for n in NUTRIENTS:
                dish_pairs[n].append((case["truth"][n], total[n]))
    return {
        "dishes": len(cases), "dishes_fully_matched": len(dish_pairs["kcal"]),
        "ingredient_coverage_pct": round(100 * found / max(1, seen), 1),
        "weight_coverage_pct": round(100 * grams_found / max(1e-9, grams_all), 1),
        "errors_on_fully_matched": {n: error_metrics(dish_pairs[n], n) for n in NUTRIENTS},
    }


def legacy_normalize(case):
    """Label parsing as it was before this work (commit 1227397)."""
    def f(key):
        try:
            return float(case["raw_nutriments"].get(key))
        except (TypeError, ValueError):
            return 0.0
    return {"kcal": f("energy-kcal_100g"), "protein": f("proteins_100g"),
            "carbs": f("carbohydrates_100g"), "fat": f("fat_100g")}


def current_normalize(case):
    p = normalize_product(case["barcode"], {"product": {
        "nutriments": case["raw_nutriments"], "serving_quantity": case["serving_quantity"]}})
    return {n: p[f"{n}_100g"] for n in NUTRIENTS}


def label_stage(cases, normalize):
    false_zero = wrong = values = products_bad = 0
    for case in cases:
        got, bad = normalize(case), False
        for n in NUTRIENTS:
            values += 1
            truth = case["truth"][n]
            if truth is None and got[n] == 0:
                false_zero += 1
                bad = True
            elif truth is not None and (got[n] is None or abs(got[n] - float(truth)) > 0.01):
                wrong += 1
        products_bad += bad
    return {"products": len(cases), "values": values, "invented_zeros": false_zero, "wrong_values": wrong,
            "products_with_invented_zeros_pct": round(100 * products_bad / max(1, len(cases)), 1)}


def adversarial_stage(cases):
    accepted = [c["name"] for c in cases if match(c["name"]) is not None]
    return {"inputs": len(cases), "wrongly_matched": len(accepted), "examples": accepted}


def percentile(values, q):
    values = sorted(values)
    return round(values[min(len(values) - 1, int(q * len(values)))], 2)


def live_stage(cases, limit):
    from nutrition.reference import _words
    from recognition import get_provider, ground_foods

    provider = get_provider()
    if provider.name == "disabled":
        return {"status": "blocked", "reason": "no GEMINI_API_KEY or ANTHROPIC_API_KEY configured"}
    photo_cases = [c for c in cases if c.get("image") and c["split"] == "test"]
    random.Random(7).shuffle(photo_cases)
    latencies, failures, tp, fp, fn = [], 0, 0, 0, 0
    grams, raw, grounded = [], {n: [] for n in NUTRIENTS}, {n: [] for n in NUTRIENTS}

    for case in photo_cases[:limit]:
        image = urllib.request.urlopen(case["image"], timeout=30).read()
        started = time.perf_counter()
        result = provider.recognize(image, "image/png")
        latencies.append(time.perf_counter() - started)
        if not result.foods:
            failures += 1
            continue
        truth_words = [set(_words(f["name"])) for f in case["foods"]]
        hit = set()
        for food in result.foods:
            words = set(_words(food.reference_name or food.name))
            i = next((i for i, t in enumerate(truth_words) if i not in hit and t & words), None)
            if i is None:
                fp += 1
            else:
                hit.add(i)
                tp += 1
        fn += len(truth_words) - len(hit)
        grams.append((case["truth"]["grams"], sum(f.estimated_grams for f in result.foods)))
        for bucket, foods in ((raw, result.foods), (grounded, ground_foods(result.foods))):
            for n in NUTRIENTS:
                bucket[n].append((case["truth"][n], sum(getattr(f, f"{n}_100g") * f.estimated_grams / 100 for f in foods)))

    precision, recall = tp / max(1, tp + fp), tp / max(1, tp + fn)
    return {
        "status": "ran", "provider": provider.name, "photos": len(latencies), "failures": failures,
        "precision": round(precision, 3), "recall": round(recall, 3),
        "f1": round(2 * precision * recall / max(1e-9, precision + recall), 3),
        "portion_grams": error_metrics(grams, "grams"),
        "before_model_values": {n: error_metrics(raw[n], n) for n in NUTRIENTS},
        "after_usda_grounding": {n: error_metrics(grounded[n], n) for n in NUTRIENTS},
        "latency_s": {"p50": percentile(latencies, 0.5), "p95": percentile(latencies, 0.95), "p99": percentile(latencies, 0.99)},
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", type=int, default=0, metavar="N", help="photos to send to the vision model")
    args = ap.parse_args()
    cases = json.loads((HERE / "nutrition_dataset.json").read_text())["cases"]
    by = lambda *cats, split=None: [c for c in cases if c["category"] in cats and split in (None, c["split"])]  # noqa: E731
    packaged = by("packaged")
    blocked = {"status": "not_run", "reason": "pass --live N with an API key to measure photo recognition"}
    live = live_stage(cases, args.live) if args.live else blocked

    baseline = {
        "commit": "1227397", "labels": label_stage(packaged, legacy_normalize),
        "reference_lookup": {"status": "did not exist", "note": "nutrients came from the vision model's memory"},
        "photo_recognition": live if live["status"] != "ran" else {**live, "after_usda_grounding": None},
    }
    optimized = {
        "labels": label_stage(packaged, current_normalize),
        "reference_lookup": {
            split: {cat: reference_stage(by(cat, split=split)) for cat in ("single_food", "composite_meal", "portion_estimation")}
            | {"all": reference_stage(by("single_food", "composite_meal", "portion_estimation", split=split))}
            for split in ("dev", "test")
        },
        "adversarial": adversarial_stage(by("adversarial")),
        "photo_recognition": live,
    }
    for name, data in (("baseline", baseline), ("optimized", optimized)):
        (HERE / f"results_{name}.json").write_text(json.dumps(data, indent=1) + "\n")
    print(json.dumps({"labels_before": baseline["labels"], "labels_after": optimized["labels"],
                      "lookup_test": optimized["reference_lookup"]["test"]["all"],
                      "adversarial": optimized["adversarial"], "photo": live}, indent=1))


if __name__ == "__main__":
    main()
