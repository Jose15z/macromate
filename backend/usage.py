"""Daily limits for paid AI, and the one-row-a-day record of who came back.

Counts live in the database, so a restart or a second server cannot reset
them. Days are UTC.
"""

import logging
import math
import os
import threading
from datetime import datetime, timedelta, timezone

import alerts
from db import get_conn

log = logging.getLogger("macromate.usage")

KEEP_DAYS = 180


def _env_int(name: str, default: int) -> int:
    try:
        return max(0, int(os.environ.get(name, default)))
    except ValueError:
        log.warning("%s is not a whole number; using %s", name, default)
        return default


def limit_for(kind: str) -> int:
    return _env_int({"photo": "AI_PHOTOS_PER_DAY", "ideas": "AI_IDEAS_PER_DAY"}[kind], 10)


def total_limit() -> int:
    """AI calls per day for the whole service, whoever makes them."""
    return _env_int("AI_TOTAL_PER_DAY", 200)


def today() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def hours_to_reset() -> int:
    now = datetime.now(timezone.utc)
    midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    return max(1, math.ceil((midnight - now).total_seconds() / 3600))


class DailyLimit(Exception):
    """Turned into a 429 in main.py. scope is "user" or "service"."""

    def __init__(self, kind: str, scope: str, limit: int):
        super().__init__(kind, scope)
        self.hours = hours_to_reset()
        detail = (
            f"You have used today's {limit}. Try again in about {self.hours} h."
            if scope == "user"
            else f"This feature is resting for today. Try again in about {self.hours} h."
        )
        self.body = {"detail": detail, "code": f"daily_{scope}", "limit": limit, "hours": self.hours}


def count(conn, name: str, limit: int | None = None) -> bool:
    """Add one to a service-wide counter; False when it is already at `limit`."""
    if limit is not None and limit <= 0:
        return False
    guard, extra = ("", ()) if limit is None else (" WHERE daily_counters.n < ?", (limit,))
    return conn.execute(
        "INSERT INTO daily_counters (day, name, n) VALUES (?, ?, 1) "
        "ON CONFLICT (day, name) DO UPDATE SET n = daily_counters.n + 1" + guard,
        (today(), name, *extra),
    ).rowcount > 0


def take(user_id: int, kind: str):
    """Spend one AI call, or raise DailyLimit. Each check-and-add is a single
    statement, so parallel requests cannot slip past a limit."""
    limit, total = limit_for(kind), total_limit()
    conn = get_conn()
    try:
        mine = limit > 0 and conn.execute(
            "INSERT INTO usage_daily (user_id, day, kind, n) VALUES (?, ?, ?, 1) "
            "ON CONFLICT (user_id, day, kind) DO UPDATE SET n = usage_daily.n + 1 "
            "WHERE usage_daily.n < ?",
            (user_id, today(), kind, limit),
        ).rowcount > 0
        if not mine:
            raise DailyLimit(kind, "user", limit)
        if not count(conn, "ai", total):
            # closing without commit also undoes the personal count
            alerts.report("limit", "DailyBudgetReached", "AI calls for the whole service")
            raise DailyLimit(kind, "service", total)
        count(conn, kind)
        conn.commit()
    finally:
        conn.close()


def give_back(user_id: int, kind: str):
    """The provider was down: do not charge the person. The service-wide
    count stays, because a call that timed out may still be billed."""
    conn = get_conn()
    try:
        conn.execute(
            "UPDATE usage_daily SET n = n - 1 WHERE user_id = ? AND day = ? AND kind = ? AND n > 0",
            (user_id, today(), kind),
        )
        conn.commit()
    finally:
        conn.close()


def left(user_id: int, kind: str) -> int:
    conn = get_conn()
    try:
        mine = conn.execute(
            "SELECT n FROM usage_daily WHERE user_id = ? AND day = ? AND kind = ?",
            (user_id, today(), kind),
        ).fetchone()
        total = conn.execute(
            "SELECT n FROM daily_counters WHERE day = ? AND name = 'ai'", (today(),)
        ).fetchone()
    finally:
        conn.close()
    return max(0, min(
        limit_for(kind) - (mine["n"] if mine else 0),
        total_limit() - (total["n"] if total else 0),
    ))


_prune_lock = threading.Lock()
_pruned_on = ""


def record_open(user_id: int):
    """Note that this account opened the app today. Never breaks the request."""
    global _pruned_on
    try:
        conn = get_conn()
        try:
            conn.execute(
                "INSERT INTO usage_daily (user_id, day, kind, n) VALUES (?, ?, 'open', 1) "
                "ON CONFLICT (user_id, day, kind) DO NOTHING",
                (user_id, today()),
            )
            with _prune_lock:
                due, _pruned_on = _pruned_on != today(), today()
            if due:
                cutoff = (datetime.now(timezone.utc) - timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")
                conn.execute("DELETE FROM usage_daily WHERE day < ?", (cutoff,))
                conn.execute("DELETE FROM error_log WHERE last_at < ?", (cutoff,))
            conn.commit()
        finally:
            conn.close()
    except Exception:
        log.exception("Could not record daily use")
