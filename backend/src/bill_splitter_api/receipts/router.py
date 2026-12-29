import logging
from functools import lru_cache
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from google import genai
from google.genai import types

from bill_splitter_api.config import Settings, get_settings

from .extractor import ExtractionError, GeminiReceiptExtractor, ReceiptExtractor
from .schemas import ScannedReceipt
from .service import to_scanned_receipt

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/receipts", tags=["receipts"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}

SettingsDep = Annotated[Settings, Depends(get_settings)]


@lru_cache
def _gemini_client(api_key: str) -> genai.Client:
    # No retries: a busy (503) or slow model is skipped for the next fallback model right away
    # instead of waiting through the SDK's backoff. The extractor enforces the time limit.
    retry = types.HttpRetryOptions(attempts=1)
    return genai.Client(api_key=api_key, http_options=types.HttpOptions(retry_options=retry))


def get_extractor(settings: SettingsDep) -> ReceiptExtractor:
    if settings.gemini_api_key is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "AI bill reading is not set up.")
    client = _gemini_client(settings.gemini_api_key.get_secret_value())
    models = [settings.gemini_model, *settings.gemini_fallback_models]
    return GeminiReceiptExtractor(client, models, settings.gemini_timeout_seconds)


@router.post("/scan")
async def scan_receipt(
    photo: Annotated[UploadFile, File(description="A photo of the bill, cropped to the bill.")],
    extractor: Annotated[ReceiptExtractor, Depends(get_extractor)],
    settings: SettingsDep,
) -> ScannedReceipt:
    if photo.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Upload a JPG, PNG, WebP or HEIC photo."
        )
    # Read one byte past the limit so oversized uploads are rejected without loading them fully.
    image = await photo.read(settings.max_upload_bytes + 1)
    if len(image) > settings.max_upload_bytes:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "The photo is too large.")
    if not image:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The photo is empty.")

    try:
        extracted = await extractor.extract(image, photo.content_type)
    except ExtractionError:
        logger.exception("Receipt extraction failed")
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY, "Could not read the bill right now. Try again."
        ) from None

    if not extracted.is_receipt:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "This photo does not look like a bill."
        )
    return to_scanned_receipt(extracted)
