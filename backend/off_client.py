import math
import time

import requests
from fastapi import HTTPException

from nutrition.barcode import lookup_codes
from nutrition.consistency import label_warnings

OFF_URL = "https://world.openfoodfacts.org/api/v2/product/{barcode}.json"
OFF_SEARCH_URL = "https://world.openfoodfacts.org/cgi/search.pl"

# OpenFoodFacts rejects requests without an identifying User-Agent (403)
OFF_HEADERS = {"User-Agent": "MacroGarden/1.0 (personal nutrition tracker)"}


KJ_PER_KCAL = 4.184
MACRO_KEYS = {"protein": "proteins", "carbs": "carbohydrates", "fat": "fat"}


def _number(value) -> float | None:
    """A finite, non-negative number, or None. Never a made-up zero."""
    try:
        out = float(value)
    except (TypeError, ValueError):
        return None
    return out if math.isfinite(out) and out >= 0 else None


def _per_100g(nutr: dict, key: str, serving_g: float | None) -> float | None:
    """Value per 100 g, derived from the per-serving figure if that is all
    the label gives."""
    value = _number(nutr.get(f"{key}_100g"))
    if value is None and serving_g:
        per_serving = _number(nutr.get(f"{key}_serving"))
        if per_serving is not None:
            value = per_serving * 100.0 / serving_g
    return value


def _energy_kcal(nutr: dict, serving_g: float | None) -> float | None:
    """Labels state energy in kcal, kJ or both. `energy` is always kJ."""
    kcal = _per_100g(nutr, "energy-kcal", serving_g)
    if kcal is not None:
        return kcal
    for key in ("energy-kj", "energy"):
        kj = _per_100g(nutr, key, serving_g)
        if kj is not None:
            return kj / KJ_PER_KCAL
    return None


def normalize_product(barcode: str, data: dict) -> dict:
    """Map an OpenFoodFacts record to our per-100 g shape.

    A nutrient the label does not state is None and listed in `missing`, so
    the client can ask for it instead of logging a false zero.
    """
    p = data.get("product", {}) or {}
    nutr = p.get("nutriments", {}) or {}

    name = p.get("product_name") or p.get("generic_name") or "Unknown product"
    brand = p.get("brands") or ""
    image = p.get("image_url") or ""
    if not image.startswith(("https://", "http://")):
        image = ""  # never pass through non-web schemes from upstream data

    serving_size_g = _number(p.get("serving_quantity")) or None

    values = {"kcal": _energy_kcal(nutr, serving_size_g)}
    for ours, theirs in MACRO_KEYS.items():
        values[ours] = _per_100g(nutr, theirs, serving_size_g)

    return {
        "barcode": barcode,
        "name": name,
        "brand": brand,
        "image": image,
        **{f"{k}_100g": None if v is None else round(v, 2) for k, v in values.items()},
        "serving_size_g": serving_size_g,
        "fiber_100g": _per_100g(nutr, "fiber", serving_size_g),
        "sugar_100g": _per_100g(nutr, "sugars", serving_size_g),
        "sodium_100g": _per_100g(nutr, "sodium", serving_size_g),
        "missing": [k for k, v in values.items() if v is None],
        "warnings": label_warnings(**values),
        "source": "openfoodfacts",
    }


_SEARCH_FIELDS = "code,product_name,generic_name,brands,image_url,nutriments,serving_quantity"
_search_cache: dict[str, tuple[float, list]] = {}
_SEARCH_CACHE_TTL = 600  # seconds
_SEARCH_CACHE_MAX = 500  # entries


def _normalize_hits(products: list[dict]) -> list[dict]:
    results = []
    for p in products:
        code = str(p.get("code") or "")
        if not code.isdigit():
            continue
        # search-a-licious returns brands as a list
        if isinstance(p.get("brands"), list):
            # tags come language-prefixed ("xx:Clover leaf"); keep the name
            p = {**p, "brands": ", ".join(b.split(":", 1)[-1] for b in p["brands"])}
        normalized = normalize_product(code, {"product": p})
        # skip entries with no usable nutrition at all
        if "kcal" in normalized["missing"] or len(normalized["missing"]) > 1:
            continue
        results.append(normalized)
    return results


def search_products(query: str, page_size: int = 12) -> list[dict]:
    """Free-text product search on OpenFoodFacts, normalized like fetch_product.

    Uses the dedicated search service (search.openfoodfacts.org) first and
    falls back to the classic cgi endpoint, which is heavily rate-limited.
    Successful results are cached briefly to spare both services."""
    key = query.lower()
    cached = _search_cache.get(key)
    if cached and time.time() - cached[0] < _SEARCH_CACHE_TTL:
        return cached[1]

    results = None
    try:
        r = requests.get(
            "https://search.openfoodfacts.org/search",
            params={"q": query, "page_size": page_size, "fields": _SEARCH_FIELDS},
            timeout=15,
            headers=OFF_HEADERS,
        )
        if r.status_code == 200:
            results = _normalize_hits(r.json().get("hits", []))
    except requests.RequestException:
        pass

    if results is None:
        try:
            r = requests.get(
                OFF_SEARCH_URL,
                params={
                    "search_terms": query,
                    "search_simple": 1,
                    "action": "process",
                    "json": 1,
                    "page_size": page_size,
                    "fields": _SEARCH_FIELDS,
                },
                timeout=15,
                headers=OFF_HEADERS,
            )
        except requests.RequestException:
            raise HTTPException(status_code=502, detail="Could not reach OpenFoodFacts")
        if r.status_code != 200:
            raise HTTPException(status_code=502, detail="Upstream API error")
        results = _normalize_hits(r.json().get("products", []))

    if len(_search_cache) >= _SEARCH_CACHE_MAX:
        # drop the oldest half so attacker-chosen queries can't grow it forever
        for k in sorted(_search_cache, key=lambda k: _search_cache[k][0])[: _SEARCH_CACHE_MAX // 2]:
            del _search_cache[k]
    _search_cache[key] = (time.time(), results)
    return results


_PRODUCT_FIELDS = _SEARCH_FIELDS
_product_cache: dict[str, tuple[float, dict | None]] = {}
_PRODUCT_CACHE_TTL = 3600
_PRODUCT_CACHE_MAX = 1000


def _fetch_raw(code: str) -> dict | None:
    """The raw record for one code, or None when OpenFoodFacts has none."""
    try:
        r = requests.get(
            OFF_URL.format(barcode=code),
            params={"fields": _PRODUCT_FIELDS},
            timeout=10,
            headers=OFF_HEADERS,
        )
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Could not reach OpenFoodFacts")
    if r.status_code == 404:
        return None
    if r.status_code != 200:
        raise HTTPException(status_code=502, detail="Upstream API error")
    try:
        data = r.json()
    except ValueError:
        raise HTTPException(status_code=502, detail="Upstream API error")
    return data if data.get("status") == 1 else None


def fetch_product(barcode: str) -> dict:
    """Look a barcode up, trying its equivalent spellings (UPC-A is EAN-13
    with a leading zero). Hits and misses are cached for an hour."""
    if not barcode.isdigit():
        raise HTTPException(status_code=422, detail="Invalid barcode")

    cached = _product_cache.get(barcode)
    if cached and time.time() - cached[0] < _PRODUCT_CACHE_TTL:
        product = cached[1]
    else:
        product = None
        for code in lookup_codes(barcode):
            data = _fetch_raw(code)
            if data is not None:
                product = normalize_product(barcode, data)
                break
        if len(_product_cache) >= _PRODUCT_CACHE_MAX:
            for k in sorted(_product_cache, key=lambda k: _product_cache[k][0])[: _PRODUCT_CACHE_MAX // 2]:
                del _product_cache[k]
        _product_cache[barcode] = (time.time(), product)

    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return dict(product)
