"""Small in-memory sliding-window rate limiter.

Protects credential endpoints from brute force / email bombing and the
AI endpoints from quota abuse. State lives in process memory, which is
enough for a single-instance deployment; behind several workers each one
enforces its own budget (still a hard upper bound per worker).
"""

import os
import threading
import time
from collections import deque

from fastapi import HTTPException, Request

# Number of reverse proxies in front of the app that append to
# X-Forwarded-For (Render's edge = 1). The client IP is read that many hops
# from the right, so a client cannot spoof it by sending its own header.
TRUSTED_PROXY_HOPS = int(os.environ.get("TRUSTED_PROXY_HOPS", "1"))

# For local end-to-end runs only. Ignored whenever a real database is in use.
_DISABLED = os.environ.get("RATE_LIMIT_DISABLED") == "1" and not os.environ.get("DATABASE_URL")

_lock = threading.Lock()
_hits: dict[str, deque] = {}
_last_sweep = 0.0
_SWEEP_EVERY = 300  # seconds
_MAX_WINDOW = 3600


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    parts = [p.strip() for p in forwarded.split(",") if p.strip()]
    if TRUSTED_PROXY_HOPS > 0 and len(parts) >= TRUSTED_PROXY_HOPS:
        return parts[-TRUSTED_PROXY_HOPS]
    return request.client.host if request.client else "unknown"


def _sweep(now: float):
    global _last_sweep
    if now - _last_sweep < _SWEEP_EVERY:
        return
    _last_sweep = now
    for key in [k for k, q in _hits.items() if not q or now - q[-1] > _MAX_WINDOW]:
        del _hits[key]


def hit(key: str, limit: int, window: int):
    """Record one attempt for `key`; raise 429 when over `limit` per `window` s."""
    if _DISABLED:
        return
    now = time.monotonic()
    with _lock:
        _sweep(now)
        q = _hits.setdefault(key, deque())
        while q and now - q[0] > window:
            q.popleft()
        if len(q) >= limit:
            retry = int(window - (now - q[0])) + 1
            raise HTTPException(
                status_code=429,
                detail="Too many attempts. Please wait a few minutes and try again.",
                headers={"Retry-After": str(retry)},
            )
        q.append(now)


def reset():
    """Clear all counters (used by tests)."""
    with _lock:
        _hits.clear()
