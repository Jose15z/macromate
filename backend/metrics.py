"""Totals for the owner's page. Aggregates only: no names, emails or foods.

"Came back" means the person added food to the diary in that stretch of days
after signing up. Only people whose stretch has fully passed are counted, so
a new account never looks like one that left.
"""

from datetime import date, datetime, timedelta, timezone

import usage
from db import get_conn

STRETCHES = [("first_week", 1, 6), ("second_week", 7, 13), ("after_month", 30, 36)]


def came_back(joined: dict[int, date], logged: dict[int, set[date]], today: date) -> list[dict]:
    out = []
    for name, start, end in STRETCHES:
        group = [u for u, d in joined.items() if d + timedelta(days=end) < today]
        back = sum(
            any(start <= (day - joined[u]).days <= end for day in logged.get(u, ()))
            for u in group
        )
        out.append({"name": name, "from_day": start, "to_day": end, "people": len(group), "back": back})
    return out


def summary(owner_id: int) -> dict:
    now = datetime.now(timezone.utc)
    today = now.date()
    week_start = (today - timedelta(days=6)).isoformat()
    oldest = (today - timedelta(days=usage.KEEP_DAYS)).isoformat()
    conn = get_conn()

    def one(sql, *params):
        return conn.execute(sql, params).fetchone()["n"]

    try:
        joined = {
            r["id"]: date.fromisoformat(r["created_at"][:10])
            for r in conn.execute(
                "SELECT id, created_at FROM users WHERE id <> ? AND created_at >= ?", (owner_id, oldest)
            ).fetchall()
        }
        logged: dict[int, set[date]] = {}
        for r in conn.execute(
            "SELECT DISTINCT user_id, substr(created_at, 1, 10) AS day FROM entries "
            "WHERE user_id <> ? AND created_at >= ?", (owner_id, oldest),
        ).fetchall():
            logged.setdefault(r["user_id"], set()).add(date.fromisoformat(r["day"]))

        sources = {r["source"]: r["n"] for r in conn.execute(
            "SELECT f.source, COUNT(*) AS n FROM entries e JOIN foods f ON f.id = e.food_id "
            "WHERE e.user_id <> ? AND e.created_at >= ? GROUP BY f.source", (owner_id, week_start),
        ).fetchall()}
        errors = [dict(r) for r in conn.execute(
            "SELECT source, kind, place, n, first_at, last_at FROM error_log "
            "WHERE last_at >= ? ORDER BY last_at DESC LIMIT 20",
            ((today - timedelta(days=30)).isoformat(),),
        ).fetchall()]
        return {
            "accounts": one("SELECT COUNT(*) AS n FROM users WHERE id <> ?", owner_id),
            "new_week": sum(d.isoformat() >= week_start for d in joined.values()),
            "deleted": one("SELECT COALESCE(SUM(n), 0) AS n FROM daily_counters WHERE name = 'deleted'"),
            "opened_week": one(
                "SELECT COUNT(DISTINCT user_id) AS n FROM usage_daily "
                "WHERE kind = 'open' AND user_id <> ? AND day >= ?", owner_id, week_start),
            "logged_week": sum(any(d.isoformat() >= week_start for d in days) for days in logged.values()),
            "camp_week": one(
                "SELECT COUNT(DISTINCT user_id) AS n FROM game_events WHERE user_id <> ? AND at >= ?",
                owner_id, week_start),
            "came_back": came_back(joined, logged, today),
            "foods_week": {"photo": sources.get("ai", 0), "packaged": sources.get("off", 0),
                           "manual": sources.get("manual", 0)},
            "ai": {
                "today": one("SELECT COALESCE(SUM(n), 0) AS n FROM daily_counters WHERE name = 'ai' AND day = ?",
                             today.isoformat()),
                "limit": usage.total_limit(),
                "week": one("SELECT COALESCE(SUM(n), 0) AS n FROM daily_counters WHERE name = 'ai' AND day >= ?",
                            week_start),
            },
            "errors": errors,
        }
    finally:
        conn.close()
