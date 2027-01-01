"""Shared fixtures. The app is imported against a throwaway SQLite file so
tests never touch backend/macromate.db or a real Postgres."""

import json
import os
import sys
import tempfile
import uuid
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
os.environ.pop("DATABASE_URL", None)
if os.environ.get("TEST_DATABASE_URL"):  # run the same suite on PostgreSQL
    os.environ["DATABASE_URL"] = os.environ["TEST_DATABASE_URL"]

import db  # noqa: E402

db.DB_PATH = Path(tempfile.mkdtemp()) / "test.db"

import alerts  # noqa: E402
import main  # noqa: E402  (runs init_db against the temp file)
import auth  # noqa: E402
import ratelimit  # noqa: E402
import recognition  # noqa: E402

FIXTURES = BACKEND / "tests" / "fixtures"


# --- tiny but genuine image headers -------------------------------------
JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00" + b"\x00" * 64
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
GIF = b"GIF89a" + b"\x00" * 64
WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 " + b"\x00" * 64
HEIC = b"\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic" + b"\x00" * 64
HEIF = b"\x00\x00\x00\x18ftypmif1\x00\x00\x00\x00mif1heic" + b"\x00" * 64


class FakeResponse:
    def __init__(self, status_code=200, payload=None, text=None):
        self.status_code = status_code
        self._payload = payload
        self._text = text

    def json(self):
        if self._payload is None:
            raise ValueError("no json")
        return self._payload

    def raise_for_status(self):
        if self.status_code >= 400:
            import requests

            raise requests.HTTPError(f"HTTP {self.status_code}")


def gemini_ok(foods, **extra_part):
    """A 200 generateContent response carrying `foods` as structured JSON."""
    part = {"text": json.dumps({"foods": foods}), **extra_part}
    return FakeResponse(200, {"candidates": [{"content": {"parts": [part]}}]})


def gemini_error(status, message="boom", status_name="UNAVAILABLE", details=None):
    err = {"code": status, "message": message, "status": status_name}
    if details:
        err["details"] = details
    return FakeResponse(status, {"error": err})


APPLE = {
    "name": "Apple",
    "estimated_grams": 150,
    "kcal_100g": 52,
    "protein_100g": 0.3,
    "carbs_100g": 14,
    "fat_100g": 0.2,
    "confidence": 0.92,
}


@pytest.fixture(autouse=True)
def _isolate(monkeypatch):
    """Fresh provider state, empty rate limiter, no real keys or network."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    for name in ("AI_PHOTOS_PER_DAY", "AI_IDEAS_PER_DAY", "AI_TOTAL_PER_DAY",
                 "ALERT_EMAIL", "RESEND_API_KEY", "ADMIN_USER_ID"):
        monkeypatch.delenv(name, raising=False)
    conn = db.get_conn()
    for table in ("usage_daily", "daily_counters", "error_log"):
        conn.execute(f"DELETE FROM {table}")
    conn.commit()
    conn.close()
    alerts._mailed_offline.clear()
    # no background thread in tests: reports are stored before the call returns
    monkeypatch.setattr(alerts._worker, "submit", lambda run: run())
    recognition._gemini_candidates_cache = None
    recognition._gemini_preferred = None
    ratelimit._hits.clear()
    yield
    recognition._gemini_candidates_cache = None
    recognition._gemini_preferred = None


@pytest.fixture
def user_id():
    conn = db.get_conn()
    new = db.insert_and_get_id(
        conn, "INSERT INTO users (email, password_hash) VALUES (?, 'x')", (f"{uuid.uuid4()}@example.com",)
    )
    conn.commit()
    conn.close()
    return new


@pytest.fixture
def client(user_id):
    from fastapi.testclient import TestClient

    main.app.dependency_overrides[auth.get_current_user] = lambda: {"id": user_id}
    with TestClient(main.app) as c:
        yield c
    main.app.dependency_overrides.clear()


@pytest.fixture
def anon_client():
    from fastapi.testclient import TestClient

    main.app.dependency_overrides.clear()
    with TestClient(main.app) as c:
        yield c


class GeminiStub:
    """Records generateContent calls and answers from a scripted queue.

    `models` is what ListModels returns; `responses` maps a model name to a
    list of responses (or exceptions) served in order, or a default list
    under the key None.
    """

    def __init__(self, models=("gemini-3.8-flash",), responses=None):
        self.models = list(models)
        self.responses = responses or {}
        self.calls = []
        self.list_calls = 0
        self.list_fails = False

    def get(self, url, params=None, headers=None, timeout=None):
        self.list_calls += 1
        assert "key=" not in url, "API key must never be put in the URL"
        if self.list_fails:
            import requests

            raise requests.ConnectionError("down")
        return FakeResponse(
            200,
            {
                "models": [
                    {"name": f"models/{m}", "supportedGenerationMethods": ["generateContent"]}
                    for m in self.models
                ]
            },
        )

    def post(self, url, json=None, headers=None, timeout=None):
        model = url.split("/models/")[1].split(":")[0]
        self.calls.append({"model": model, "body": json, "headers": headers, "url": url})
        assert "key=" not in url, "API key must never be put in the URL"
        queue = self.responses.get(model) or self.responses.get(None)
        if not queue:
            return gemini_ok([APPLE])
        resp = queue.pop(0) if len(queue) > 1 else queue[0]
        if isinstance(resp, Exception):
            raise resp
        return resp


@pytest.fixture
def gemini(monkeypatch):
    """Gemini enabled with a fake key and all HTTP traffic stubbed."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    stub = GeminiStub()
    monkeypatch.setattr(recognition.requests, "get", stub.get)
    monkeypatch.setattr(recognition.requests, "post", stub.post)
    return stub
