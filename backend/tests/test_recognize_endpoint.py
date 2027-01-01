"""POST /api/recognize — upload handling, end to end through the app."""

import pytest

from conftest import APPLE, FIXTURES, GIF, HEIC, HEIF, JPEG, PNG, WEBP, gemini_error
from routers.recognize import MAX_IMAGE_BYTES, _sniff_image_type


def upload(client, data, content_type="image/jpeg", filename="photo.jpg"):
    files = {"image": (filename, data, content_type)} if content_type is not None else {
        "image": (filename, data)
    }
    return client.post("/api/recognize", files=files)


# --- the regression: declared type must not decide -----------------------

@pytest.mark.parametrize(
    "declared",
    ["image/jpeg", "image/jpg", "image/pjpeg", "application/octet-stream", "", None, "text/plain"],
)
def test_jpeg_is_accepted_whatever_the_browser_calls_it(client, gemini, declared):
    """Android/desktop browsers label camera JPEGs inconsistently; the bytes win."""
    r = upload(client, JPEG, declared)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["available"] is True
    assert [f["name"] for f in body["foods"]] == ["Apple"]
    assert gemini.calls[0]["body"]["contents"][0]["parts"][0]["inlineData"]["mimeType"] == "image/jpeg"


@pytest.mark.parametrize(
    "data,expected",
    [(JPEG, "image/jpeg"), (PNG, "image/png"), (GIF, "image/gif"), (WEBP, "image/webp"),
     (HEIC, "image/heic"), (HEIF, "image/heif")],
    ids=["jpeg", "png", "gif", "webp", "heic", "heif"],
)
def test_every_supported_format_reaches_gemini_with_its_real_type(client, gemini, data, expected):
    r = upload(client, data, "application/octet-stream")
    assert r.status_code == 200, r.text
    sent = gemini.calls[0]["body"]["contents"][0]["parts"][0]["inlineData"]
    assert sent["mimeType"] == expected


def test_real_food_photo_is_sent_intact(client, gemini):
    import base64

    photo = (FIXTURES / "salad-bowl.jpg").read_bytes()
    r = upload(client, photo, "image/jpeg", "salad-bowl.jpg")
    assert r.status_code == 200
    sent = gemini.calls[0]["body"]["contents"][0]["parts"][0]["inlineData"]
    assert base64.b64decode(sent["data"]) == photo


def test_mislabelled_type_is_corrected_from_bytes(client, gemini):
    r = upload(client, PNG, "image/jpeg", "photo.jpg")
    assert r.status_code == 200
    assert gemini.calls[0]["body"]["contents"][0]["parts"][0]["inlineData"]["mimeType"] == "image/png"


# --- rejections ------------------------------------------------------------

def test_non_image_is_rejected_even_when_labelled_jpeg(client, gemini):
    r = upload(client, b"<html><script>alert(1)</script>", "image/jpeg")
    assert r.status_code == 415
    assert gemini.calls == []


def test_empty_upload_is_rejected(client, gemini):
    r = upload(client, b"", "image/jpeg")
    assert r.status_code == 400
    assert gemini.calls == []


def test_oversized_upload_is_rejected(client, gemini):
    r = upload(client, JPEG + b"\x00" * MAX_IMAGE_BYTES, "image/jpeg")
    assert r.status_code == 413
    assert gemini.calls == []


def test_missing_file_field_is_422(client, gemini):
    r = client.post("/api/recognize", files={"photo": ("p.jpg", JPEG, "image/jpeg")})
    assert r.status_code == 422


def test_requires_authentication(anon_client):
    r = anon_client.post("/api/recognize", files={"image": ("p.jpg", JPEG, "image/jpeg")})
    assert r.status_code in (401, 403)


def test_heic_rejected_with_clear_message_when_provider_cannot_read_it(client, monkeypatch):
    # Claude does not accept HEIC; the user should be told, not get a 500
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-test")
    r = upload(client, HEIC, "image/heic", "IMG_0001.HEIC")
    assert r.status_code == 415
    assert "JPEG" in r.json()["detail"]


def test_rate_limit_kicks_in_after_30_photos_an_hour(client, gemini, monkeypatch):
    monkeypatch.setenv("AI_PHOTOS_PER_DAY", "100")
    for _ in range(30):
        assert upload(client, JPEG).status_code == 200
    r = upload(client, JPEG)
    assert r.status_code == 429
    assert "Retry-After" in r.headers


# --- provider outcomes surface as friendly results ----------------------------

def test_not_configured_returns_unavailable_not_an_error(client):
    r = upload(client, JPEG)
    assert r.status_code == 200
    body = r.json()
    assert body == {**body, "available": False, "provider": "disabled", "foods": []}
    assert "GEMINI_API_KEY" in body["message"]


def test_upstream_failure_is_reported_without_leaking_details(client, gemini):
    gemini.responses = {None: [gemini_error(503, "models/gemini-3.8-flash is overloaded")]}
    r = upload(client, JPEG)
    assert r.status_code == 200
    body = r.json()
    assert body["foods"] == []
    assert "temporarily unavailable" in body["message"]
    assert "gemini-3.8" not in body["message"]


def test_response_shape_matches_what_the_frontend_reads(client, gemini):
    body = upload(client, JPEG).json()
    assert set(body) == {"available", "provider", "foods", "message"}
    assert set(APPLE) | {"source", "source_name", "grams_low", "grams_high"} <= set(body["foods"][0])


# --- sniffer unit tests ---------------------------------------------------------

@pytest.mark.parametrize(
    "data",
    [b"", b"\xff\xd8", b"RIFF\x00\x00\x00\x00WAVE", b"\x00\x00\x00\x18ftypmp42", b"%PDF-1.7", b"BM" + b"\x00" * 20],
)
def test_sniffer_rejects_non_images_and_truncated_headers(data):
    assert _sniff_image_type(data) is None
