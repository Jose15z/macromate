from fastapi import APIRouter, Depends, HTTPException, Path

from auth import get_current_user
from db import get_conn
import ratelimit
from nutrition.barcode import is_probable_typo
from off_client import fetch_product
from schemas import BARCODE_PATTERN

router = APIRouter(prefix="/api", tags=["products"])


@router.get("/product/{barcode}")
def get_product(
    barcode: str = Path(pattern=BARCODE_PATTERN),
    user: dict = Depends(get_current_user),
):
    """Look up a product on OpenFoodFacts. If the user already has a food for
    this barcode, its id is included so the client can reuse it."""
    ratelimit.hit(f"off:{user['id']}", limit=60, window=60)
    if is_probable_typo(barcode):
        raise HTTPException(
            status_code=422,
            detail="That barcode has a mistyped digit. Check the number and try again",
        )
    product = fetch_product(barcode)

    conn = get_conn()
    try:
        existing = conn.execute(
            "SELECT id FROM foods WHERE user_id = ? AND barcode = ?",
            (user["id"], barcode),
        ).fetchone()
    finally:
        conn.close()

    product["food_id"] = existing["id"] if existing else None
    return product
