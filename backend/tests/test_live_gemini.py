"""Live check against the real Gemini API with a real food photo.

Skipped unless LIVE_GEMINI_API_KEY is set, so the normal suite never
spends quota or needs network:

    LIVE_GEMINI_API_KEY=... .venv/bin/python -m pytest tests/test_live_gemini.py -v
"""

import os

import pytest

import recognition
from conftest import FIXTURES

KEY = os.environ.get("LIVE_GEMINI_API_KEY")
pytestmark = pytest.mark.skipif(not KEY, reason="set LIVE_GEMINI_API_KEY to run")


@pytest.fixture
def live_key(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", KEY)


def test_salad_photo_is_recognised(live_key, client):
    photo = (FIXTURES / "salad-bowl.jpg").read_bytes()
    r = client.post("/api/recognize", files={"image": ("salad.jpg", photo, "image/jpeg")})
    assert r.status_code == 200
    body = r.json()
    assert body["available"] and body["provider"] == "gemini"
    assert body["foods"], f"no foods detected: {body['message']!r}"
    for food in body["foods"]:
        assert food["name"] and food["estimated_grams"] > 0
        assert 0 <= food["kcal_100g"] <= 950  # nothing beats pure fat
        assert 0 <= food["confidence"] <= 1


def test_discovered_model_list_is_usable(live_key):
    candidates = recognition._gemini_candidates(KEY)
    assert candidates and candidates != recognition.GEMINI_FALLBACK_MODELS
    assert all(recognition._model_score(m) for m in candidates)
