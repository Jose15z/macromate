"""Gemini provider: model discovery, the fallback cascade, response parsing."""

import json

import pytest
import requests

import recognition
from conftest import APPLE, JPEG, FakeResponse, gemini_error, gemini_ok
from recognition import GeminiProvider, _model_score


def recognize():
    return GeminiProvider().recognize(JPEG, "image/jpeg")


# --- model discovery & ranking -----------------------------------------------

def test_ranking_prefers_stable_full_newest_flash(gemini):
    gemini.models = [
        "gemini-2.5-flash", "gemini-3.8-flash-lite", "gemini-3.9-flash-preview",
        "gemini-3.8-pro", "gemini-3.8-flash-image", "gemini-live-3.8-flash",
        "gemini-3.8-flash-preview-tts", "text-embedding-005", "gemini-3.8-flash",
    ]
    ranked = recognition._gemini_candidates("test-key")
    assert ranked[:4] == [
        "gemini-3.8-flash",          # stable, full, newest
        "gemini-2.5-flash",          # stable, full, older
        "gemini-3.8-flash-lite",     # stable but lite
        "gemini-3.9-flash-preview",  # preview ranks below every stable flash
    ]
    assert ranked[4] == "gemini-3.8-pro"  # non-flash models come last
    for unusable in ("gemini-3.8-flash-image", "gemini-live-3.8-flash",
                     "gemini-3.8-flash-preview-tts", "text-embedding-005"):
        assert unusable not in ranked


def test_discovered_models_are_tried_best_first(gemini):
    gemini.models = ["gemini-2.5-flash", "gemini-3.8-pro", "gemini-3.8-flash"]
    result = recognize()
    assert result.foods and gemini.calls[0]["model"] == "gemini-3.8-flash"


def test_model_list_is_cached_between_photos(gemini):
    recognize()
    recognize()
    assert gemini.list_calls == 1


def test_gemini_model_env_pins_the_model(gemini, monkeypatch):
    monkeypatch.setenv("GEMINI_MODEL", "gemini-custom")
    recognize()
    assert gemini.list_calls == 0
    assert gemini.calls[0]["model"] == "gemini-custom"


def test_list_models_outage_falls_back_to_the_latest_alias(gemini):
    gemini.list_fails = True
    result = recognize()
    assert result.foods
    assert gemini.calls[0]["model"] == "gemini-flash-latest"


def test_list_models_outage_is_not_cached(gemini):
    gemini.list_fails = True
    recognize()
    gemini.list_fails = False
    gemini.models = ["gemini-3.8-flash"]
    recognize()
    assert gemini.calls[-1]["model"] == "gemini-3.8-flash"


def test_empty_model_list_uses_fallbacks(gemini):
    gemini.models = []
    assert recognize().foods
    assert gemini.calls[0]["model"] in recognition.GEMINI_FALLBACK_MODELS


# --- the cascade -----------------------------------------------------------------

@pytest.mark.parametrize("status", [404, 408, 429, 500, 502, 503, 504])
def test_transient_or_retired_model_cascades_to_next(gemini, status):
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash"]
    gemini.responses = {"gemini-3.8-flash": [gemini_error(status)]}
    result = recognize()
    assert [c["model"] for c in gemini.calls] == ["gemini-3.8-flash", "gemini-2.5-flash"]
    assert result.foods[0].name == "Apple"


@pytest.mark.parametrize(
    "status,message",
    [
        (400, "Image input modality is not enabled for models/gemini-3.8-flash"),
        (400, "JSON mode is not enabled for this model"),
        (403, "You do not have permission to access this model"),
    ],
)
def test_model_specific_400_403_cascades_instead_of_giving_up(gemini, status, message):
    """Regression: one model rejecting the request used to abort the whole photo."""
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash"]
    gemini.responses = {"gemini-3.8-flash": [gemini_error(status, message, "INVALID_ARGUMENT")]}
    result = recognize()
    assert len(gemini.calls) == 2
    assert result.foods


@pytest.mark.parametrize(
    "resp",
    [
        gemini_error(400, "API key not valid. Please pass a valid API key.", "INVALID_ARGUMENT",
                     details=[{"reason": "API_KEY_INVALID"}]),
        gemini_error(400, "API key expired. Please renew the API key.", "INVALID_ARGUMENT"),
        gemini_error(401, "Request had invalid authentication credentials.", "UNAUTHENTICATED"),
        gemini_error(403, "Method doesn't allow unregistered callers", "PERMISSION_DENIED",
                     details=[{"reason": "API_KEY_SERVICE_BLOCKED"}]),
    ],
)
def test_bad_api_key_stops_immediately(gemini, resp):
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-2.0-flash"]
    gemini.responses = {None: [resp]}
    result = recognize()
    assert len(gemini.calls) == 1
    assert result.available and not result.foods
    assert "temporarily unavailable" in result.message


def test_cascade_gives_up_after_max_attempts(gemini):
    gemini.models = [f"gemini-{v}-flash" for v in ("3.8", "3.5", "3.0", "2.5", "2.0", "1.5")]
    gemini.responses = {None: [gemini_error(503)]}
    result = recognize()
    assert len(gemini.calls) == recognition.GEMINI_MAX_ATTEMPTS
    assert not result.foods and "temporarily unavailable" in result.message


def test_timeout_on_one_model_tries_the_next(gemini):
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash"]
    gemini.responses = {"gemini-3.8-flash": [requests.Timeout("slow")]}
    assert recognize().foods
    assert len(gemini.calls) == 2


def test_connection_error_reports_network_problem(gemini):
    gemini.responses = {None: [requests.ConnectionError("dns")]}
    result = recognize()
    assert "Could not reach" in result.message
    assert len(gemini.calls) == 1


def test_working_model_is_preferred_next_time(gemini):
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash"]
    gemini.responses = {"gemini-3.8-flash": [gemini_error(503), gemini_error(503)]}
    recognize()
    gemini.calls.clear()
    recognize()
    assert gemini.calls[0]["model"] == "gemini-2.5-flash"


def test_preferred_model_is_dropped_once_it_fails(gemini):
    gemini.models = ["gemini-3.8-flash", "gemini-2.5-flash"]
    recognize()
    assert recognition._gemini_preferred == "gemini-3.8-flash"
    gemini.responses = {"gemini-3.8-flash": [gemini_error(429)]}
    recognize()
    assert recognition._gemini_preferred == "gemini-2.5-flash"


# --- request shape -----------------------------------------------------------------

def test_request_sends_image_prompt_schema_and_key_header(gemini):
    recognize()
    call = gemini.calls[0]
    assert call["headers"] == {"x-goog-api-key": "test-key"}
    parts = call["body"]["contents"][0]["parts"]
    assert parts[0]["inlineData"]["mimeType"] == "image/jpeg"
    assert parts[1]["text"] == recognition.PROMPT
    cfg = call["body"]["generationConfig"]
    assert cfg["responseMimeType"] == "application/json"
    assert cfg["responseSchema"] is recognition.GEMINI_SCHEMA


# --- response handling ---------------------------------------------------------------

def test_multiple_foods_are_returned(gemini):
    rice = {**APPLE, "name": "White rice", "estimated_grams": 180, "kcal_100g": 130}
    gemini.responses = {None: [gemini_ok([APPLE, rice])]}
    assert [f.name for f in recognize().foods] == ["Apple", "White rice"]


def test_no_food_in_photo_is_an_empty_list_not_an_error(gemini):
    gemini.responses = {None: [gemini_ok([])]}
    result = recognize()
    assert result.available and result.foods == [] and result.message == ""


def test_thought_parts_are_ignored(gemini):
    """Thinking models can return a thought summary before the JSON answer."""
    payload = {"candidates": [{"content": {"parts": [
        {"text": "Let me look at the plate...", "thought": True},
        {"text": json.dumps({"foods": [APPLE]}), "thoughtSignature": "abc"},
    ]}}]}
    gemini.responses = {None: [FakeResponse(200, payload)]}
    assert recognize().foods[0].name == "Apple"


def test_answer_split_across_parts_is_joined(gemini):
    text = json.dumps({"foods": [APPLE]})
    payload = {"candidates": [{"content": {"parts": [{"text": text[:20]}, {"text": text[20:]}]}}]}
    gemini.responses = {None: [FakeResponse(200, payload)]}
    assert recognize().foods[0].name == "Apple"


@pytest.mark.parametrize(
    "payload",
    [
        {"promptFeedback": {"blockReason": "SAFETY"}},
        {"candidates": []},
        {"candidates": [{"finishReason": "SAFETY"}]},
        {"candidates": [{"content": {"parts": []}}]},
    ],
)
def test_blocked_or_empty_answer_is_a_friendly_message(gemini, payload):
    gemini.responses = {None: [FakeResponse(200, payload)]}
    result = recognize()
    assert result.foods == [] and "could not be analyzed" in result.message
    assert len(gemini.calls) == 1  # another model won't change a content block


def test_non_json_answer_is_a_friendly_message(gemini):
    payload = {"candidates": [{"content": {"parts": [{"text": "I see a salad."}]}}]}
    gemini.responses = {None: [FakeResponse(200, payload)]}
    assert "could not be analyzed" in recognize().message


def test_one_bad_item_does_not_discard_the_others(gemini):
    """Regression: a single incomplete row used to fail the whole photo."""
    broken = {"name": "Mystery sauce", "estimated_grams": 20}  # no nutrition at all
    gemini.responses = {None: [gemini_ok([APPLE, broken])]}
    assert [f.name for f in recognize().foods] == ["Apple"]


def test_fallback_list_walks_every_pinned_model_when_discovery_fails(gemini):
    """With ListModels down, each pinned fallback gets a try before giving up."""
    gemini.list_fails = True
    gemini.responses = {None: [gemini_error(503)], "gemini-3.5-flash-lite": [gemini_ok([APPLE])]}
    result = recognize()
    assert [c["model"] for c in gemini.calls] == recognition.GEMINI_FALLBACK_MODELS
    assert result.foods[0].name == "Apple"


def test_fallback_list_has_no_retired_models():
    assert "gemini-2.5-flash" not in recognition.GEMINI_FALLBACK_MODELS
    assert len(recognition.GEMINI_FALLBACK_MODELS) <= recognition.GEMINI_MAX_ATTEMPTS


def test_flagship_without_version_number_ranks_after_flash(gemini):
    """gemini-4-argon has no "x.y" version; it must not outrank flash models."""
    gemini.models = ["gemini-4-argon", "gemini-3.8-flash", "gemini-3.8-live"]
    assert recognition._gemini_candidates("test-key") == ["gemini-3.8-flash", "gemini-4-argon"]
