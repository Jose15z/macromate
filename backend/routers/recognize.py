from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from auth import get_current_user
import ratelimit
from recognition import get_provider

router = APIRouter(prefix="/api", tags=["recognition"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


def _sniff_image_type(data: bytes) -> str | None:
    """Identify the image format from its magic bytes."""
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


@router.post("/recognize")
async def recognize_photo(
    image: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    ratelimit.hit(f"recognize:{user['id']}", limit=30, window=3600)
    media_type = image.content_type or ""
    if media_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported image type. Use JPEG, PNG, GIF or WebP.",
        )

    # read at most one byte past the limit instead of buffering any size
    data = await image.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image larger than 10 MB")
    if not data:
        raise HTTPException(status_code=400, detail="Empty image upload")
    sniffed = _sniff_image_type(data)
    if sniffed is None:
        raise HTTPException(status_code=415, detail="File is not a valid image")
    media_type = sniffed  # trust the bytes, not the client-declared type

    provider = get_provider()
    result = provider.recognize(data, media_type)
    return result.model_dump()
