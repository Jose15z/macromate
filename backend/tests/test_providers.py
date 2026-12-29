"""Provider selection and the Claude provider (Anthropic SDK mocked)."""

import sys
import types

import pytest

import recognition
from conftest import APPLE, JPEG
from recognition import ClaudeProvider, DisabledProvider, GeminiProvider, get_provider


def test_no_keys_means_disabled():
    assert isinstance(get_provider(), DisabledProvider)


def test_gemini_wins_when_both_keys_are_set(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "g")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "a")
    assert isinstance(get_provider(), GeminiProvider)


def test_anthropic_key_alone_selects_claude(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "a")
    assert isinstance(get_provider(), ClaudeProvider)


def test_every_provider_declares_the_formats_it_accepts():
    for provider in (DisabledProvider(), GeminiProvider(), ClaudeProvider()):
        assert {"image/jpeg", "image/png", "image/webp"} <= provider.media_types
    assert "image/heic" in GeminiProvider().media_types
    assert "image/heic" not in ClaudeProvider().media_types


def test_disabled_provider_explains_how_to_enable():
    result = DisabledProvider().recognize(JPEG, "image/jpeg")
    assert result.available is False and "GEMINI_API_KEY" in result.message


# --- Claude, with a fake anthropic module ----------------------------------------

class FakeAPIError(Exception):
    pass


def install_fake_anthropic(monkeypatch, behaviour):
    calls = []

    class Messages:
        def parse(self, **kwargs):
            calls.append(kwargs)
            return behaviour()

    class Anthropic:
        def __init__(self):
            self.messages = Messages()

    mod = types.SimpleNamespace(Anthropic=Anthropic, APIError=FakeAPIError)
    monkeypatch.setitem(sys.modules, "anthropic", mod)
    return calls


def parsed(foods, stop_reason="end_turn"):
    out = recognition.RecognitionOutput(foods=[recognition.DetectedFood(**f) for f in foods])
    return types.SimpleNamespace(stop_reason=stop_reason, parsed_output=out)


def test_claude_returns_detected_foods_and_sends_image(monkeypatch):
    calls = install_fake_anthropic(monkeypatch, lambda: parsed([APPLE]))
    result = ClaudeProvider().recognize(JPEG, "image/jpeg")
    assert [f.name for f in result.foods] == ["Apple"]
    image = calls[0]["messages"][0]["content"][0]
    assert image["type"] == "image" and image["source"]["media_type"] == "image/jpeg"
    assert calls[0]["output_format"] is recognition.RecognitionOutput


def test_claude_output_is_cleaned_too(monkeypatch):
    install_fake_anthropic(monkeypatch, lambda: parsed([{**APPLE, "confidence": 80}]))
    assert ClaudeProvider().recognize(JPEG, "image/jpeg").foods[0].confidence == 0.8


@pytest.mark.parametrize(
    "response",
    [types.SimpleNamespace(stop_reason="refusal", parsed_output=None),
     types.SimpleNamespace(stop_reason="end_turn", parsed_output=None)],
)
def test_claude_refusal_or_unparsed_is_friendly(monkeypatch, response):
    install_fake_anthropic(monkeypatch, lambda: response)
    result = ClaudeProvider().recognize(JPEG, "image/jpeg")
    assert result.foods == [] and "could not be analyzed" in result.message


def test_claude_api_error_is_friendly_and_hides_details(monkeypatch):
    def boom():
        raise FakeAPIError("overloaded_error: claude-opus-5 at capacity")

    install_fake_anthropic(monkeypatch, boom)
    result = ClaudeProvider().recognize(JPEG, "image/jpeg")
    assert "temporarily unavailable" in result.message and "opus" not in result.message
