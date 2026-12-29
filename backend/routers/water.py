from fastapi import APIRouter, Depends, Path

from auth import get_current_user
from db import get_conn
from schemas import DATE_PATTERN, IsoDate, WaterSet

router = APIRouter(prefix="/api", tags=["water"])


@router.get("/water/{date}")
def get_water(
    user: dict = Depends(get_current_user),
    date: IsoDate = Path(pattern=DATE_PATTERN),
):
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT ml FROM water_logs WHERE user_id = ? AND date = ?",
            (user["id"], date),
        ).fetchone()
        goal = conn.execute(
            "SELECT water_goal_ml FROM profiles WHERE user_id = ?", (user["id"],)
        ).fetchone()
    finally:
        conn.close()
    return {"date": date, "ml": row["ml"] if row else 0, "goal_ml": goal["water_goal_ml"]}


@router.put("/water/{date}")
def set_water(
    payload: WaterSet,
    user: dict = Depends(get_current_user),
    date: IsoDate = Path(pattern=DATE_PATTERN),
):
    """Set the day's total (absolute, so retries and double taps are safe)."""
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO water_logs (user_id, date, ml) VALUES (?, ?, ?)
            ON CONFLICT (user_id, date) DO UPDATE SET ml = excluded.ml
            """,
            (user["id"], date, payload.ml),
        )
        conn.commit()
    finally:
        conn.close()
    return {"date": date, "ml": payload.ml}
