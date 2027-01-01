from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

import alerts
import ratelimit
import usage
from auth import get_current_user
from recognition import get_provider, ground_foods

router = APIRouter(prefix="/api", tags=["recognition"])

MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB

# ISO-BMFF brands used by HEIC/HEIF stills (iPhone camera originals)
_HEIC_BRANDS = {b"heic", b"heix", b"hevc", b"hevx", b"heim", b"heis"}
_HEIF_BRANDS = {b"mif1", b"msf1"}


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
    if data[4:8] == b"ftyp":
        brand = data[8:12]
        if brand in _HEIC_BRANDS:
            return "image/heic"
        if brand in _HEIF_BRANDS:
            return "image/heif"
    return None


@router.post("/recognize")
async def recognize_photo(
    image: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    ratelimit.hit(f"recognize:{user['id']}", limit=30, window=3600)

    # read at most one byte past the limit instead of buffering any size
    data = await image.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image larger than 10 MB")
    if not data:
        raise HTTPException(status_code=400, detail="Empty image upload")

    # Trust the bytes, not the client-declared type: browsers label the same
    # JPEG as image/jpeg, image/jpg, application/octet-stream or nothing at all.
    media_type = _sniff_image_type(data)
    if media_type is None:
        raise HTTPException(
            status_code=415,
            detail="File is not a supported image. Use JPEG, PNG, GIF or WebP.",
        )

    provider = get_provider()
    if media_type not in provider.media_types:
        raise HTTPException(
            status_code=415,
            detail="This photo format isn't supported. Use JPEG, PNG, GIF or WebP.",
        )

    # blocking calls: keep them off the event loop so other requests proceed
    paid = provider.name != "disabled"
    if paid:
        await run_in_threadpool(usage.take, user["id"], "photo")
    result = await run_in_threadpool(provider.recognize, data, media_type)
    if paid and result.outage:
        await run_in_threadpool(usage.give_back, user["id"], "photo")
        alerts.report("ai", "PhotoServiceDown", provider.name)
    result.foods = ground_foods(result.foods)
    return result.model_dump()
