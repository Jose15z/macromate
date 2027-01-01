import os

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

import alerts
import metrics
import ratelimit
import usage
from auth import get_current_user
from recognition import get_provider

router = APIRouter(prefix="/api", tags=["ops"])


def is_owner(user_id: int) -> bool:
    """The owner is named by account number. An email would not do: sign-up
    does not prove that an address belongs to whoever typed it."""
    return os.environ.get("ADMIN_USER_ID", "").strip() == str(user_id)


class BrowserError(BaseModel):
    kind: str = Field(pattern=r"^[A-Za-z]{1,40}$")
    page: str = Field(pattern=r"^/", max_length=300)
    at: str = Field(default="", pattern=r"^([\w.-]{1,80}:\d{1,7}:\d{1,7})?$")


@router.post("/client-errors", status_code=202)
def browser_error(payload: BrowserError, request: Request):
    """Open to signed-out visitors, because sign-in pages can break too."""
    ratelimit.hit(f"browser-error:{ratelimit.client_ip(request)}", limit=10, window=3600)
    alerts.report("browser", payload.kind, f"{alerts.clean_page(payload.page)} at {payload.at or 'unknown'}")
    return {"ok": True}


@router.get("/ai/usage")
def ai_usage(user: dict = Depends(get_current_user)):
    return {
        "available": get_provider().name != "disabled",
        "photos": {"limit": usage.limit_for("photo"), "left": usage.left(user["id"], "photo")},
        "hours": usage.hours_to_reset(),
    }


@router.get("/insights")
def insights(user: dict = Depends(get_current_user)):
    if not is_owner(user["id"]):
        raise HTTPException(status_code=404, detail="Not Found")
    return metrics.summary(user["id"])
