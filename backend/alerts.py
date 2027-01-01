"""Error log and email alerts.

Only the error type and where it happened are kept: never messages, request
bodies, emails, IPs or account ids. The full traceback of a server error
stays in the server's own log.

Set ALERT_EMAIL (and RESEND_API_KEY) to get an email the first time an error
appears, and at most once a day while it continues.
"""

import hashlib
import html
import logging
import os
import re
import threading
import traceback
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

import emailer
from db import get_conn

log = logging.getLogger("macromate.alerts")

BACKEND = Path(__file__).resolve().parent
REPEAT_HOURS = 24
# Separate budgets, so a flood of browser reports cannot hide a server error
MAILS_PER_DAY = {"browser": 5}
DEFAULT_MAILS_PER_DAY = 10
MAX_BROWSER_ROWS = 200

_worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="alerts")
_slots = threading.BoundedSemaphore(50)
_mailed_offline: dict[str, datetime] = {}  # used only when the database is down


def _iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


def report(source: str, kind: str, place: str):
    """Record an error without delaying or breaking the caller."""
    if not _slots.acquire(blocking=False):
        return  # already buried in reports; the log has them all

    def run():
        try:
            _record(source, kind[:80], place[:200])
        except Exception:
            log.exception("Could not record an error")
        finally:
            _slots.release()

    _worker.submit(run)


def report_exception(exc: Exception, route: str):
    frames = [f for f in traceback.extract_tb(exc.__traceback__)
              if Path(f.filename).is_relative_to(BACKEND) and ".venv" not in f.filename]
    at = f"{Path(frames[-1].filename).relative_to(BACKEND)}:{frames[-1].lineno}" if frames else "library code"
    report("server", type(exc).__name__, f"{route} at {at}")


def clean_page(path: str) -> str:
    """A page address without anything that identifies a person or product."""
    path = path.split("?")[0].split("#")[0]
    return re.sub(r"/[^/]*\d[^/]*", "/:id", path)[:100]


def _record(source: str, kind: str, place: str):
    error_id = hashlib.sha256(f"{source}|{kind}|{place}".encode()).hexdigest()[:16]
    to = os.environ.get("ALERT_EMAIL", "").strip()
    can_mail = bool(to) and emailer.is_configured()
    now = datetime.now(timezone.utc)
    try:
        should_mail = _store(error_id, source, kind, place, now, can_mail)
    except Exception:
        log.exception("Error log is unavailable")
        last = _mailed_offline.get(error_id)
        should_mail = can_mail and len(_mailed_offline) < 50 and (
            last is None or now - last > timedelta(hours=REPEAT_HOURS)
        )
        if should_mail:
            _mailed_offline[error_id] = now
    if should_mail and not emailer.send_email(to, f"[App alert] {kind} ({source})", _mail(source, kind, place, now)):
        log.warning("Alert email was not accepted")


def _store(error_id, source, kind, place, now, can_mail) -> bool:
    """Save one occurrence. True when it is this caller's turn to email."""
    from usage import count  # usage imports this module

    conn = get_conn()
    try:
        known = conn.execute("SELECT 1 AS x FROM error_log WHERE id = ?", (error_id,)).fetchone()
        if source == "browser" and not known:
            rows = conn.execute("SELECT COUNT(*) AS n FROM error_log WHERE source = 'browser'").fetchone()
            if rows["n"] >= MAX_BROWSER_ROWS:
                return False
        conn.execute(
            "INSERT INTO error_log (id, source, kind, place, n, first_at, last_at) "
            "VALUES (?, ?, ?, ?, 1, ?, ?) "
            "ON CONFLICT (id) DO UPDATE SET n = error_log.n + 1, last_at = excluded.last_at",
            (error_id, source, kind, place, _iso(now), _iso(now)),
        )
        should_mail = can_mail and conn.execute(
            "UPDATE error_log SET notified_at = ? WHERE id = ? AND (notified_at IS NULL OR notified_at < ?)",
            (_iso(now), error_id, _iso(now - timedelta(hours=REPEAT_HOURS))),
        ).rowcount > 0
        if should_mail:
            should_mail = count(conn, f"mail:{source}", MAILS_PER_DAY.get(source, DEFAULT_MAILS_PER_DAY))
        conn.commit()
        return should_mail
    finally:
        conn.close()


def _mail(source, kind, place, now) -> str:
    return (
        f"<p><strong>{html.escape(kind)}</strong> ({html.escape(source)})</p>"
        f"<p>{html.escape(place)}</p><p>{_iso(now)} UTC</p>"
        "<p>The full detail of server errors is in the server log. "
        f"This error will not be emailed again for {REPEAT_HOURS} hours.</p>"
    )
