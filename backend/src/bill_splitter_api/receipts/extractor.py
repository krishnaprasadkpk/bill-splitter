import logging
from collections.abc import Sequence
from typing import Protocol

from google import genai
from google.genai import errors, types
from pydantic import ValidationError

from .schemas import ExtractedReceipt

logger = logging.getLogger(__name__)

PROMPT = """\
You read bills and receipts from India: restaurants, groceries and supermarkets, movie tickets, \
pharmacies, shops and online orders. List every purchased line and every charge exactly as \
printed on this bill.

- item: anything bought (food, groceries, tickets, products). `amount` is the line total \
actually charged (quantity or weight x rate), not the unit rate and not the MRP when a lower \
price is charged. `label` is the item name in Title Case, without quantity, rate, serial number \
or item code; keep sizes such as "300ml" or "1kg".
- tax: CGST, SGST, IGST, VAT, cess. One line each, as printed.
- service-charge: service charge.
- discount: discounts and coupons that are subtracted from the bill, and a round off that \
lowers the bill. Skip "You saved" or "MRP savings" notes that are already included in the \
item prices.
- tip: tips.
- fee: packing, delivery, convenience, booking, handling and platform fees, and a round off \
that raises the bill.

Always include a round off line if one is printed, even if it is small or has no sign. Give all \
amounts as positive numbers in rupees. Skip subtotals, item counts, headers, footers \
and payment details. `total` is the final amount payable, or null if you cannot read it. Do not \
guess: leave out any line whose name or amount you cannot read. Set `is_receipt` to false if \
the image is not a bill.
"""


class ExtractionError(Exception):
    """The AI service failed or returned something unusable."""


class ReceiptExtractor(Protocol):
    async def extract(self, image: bytes, mime_type: str) -> ExtractedReceipt: ...


# Overloaded (503), rate limited (429) or other server-side failures: another model may still work.
_FALLBACK_STATUS_CODES = {429, 500, 502, 503, 504}


class GeminiReceiptExtractor:
    def __init__(self, client: genai.Client, models: Sequence[str]) -> None:
        if not models:
            raise ValueError("At least one Gemini model is required")
        self._client = client
        self._models = list(dict.fromkeys(models))

    async def extract(self, image: bytes, mime_type: str) -> ExtractedReceipt:
        contents = [types.Part.from_bytes(data=image, mime_type=mime_type), PROMPT]
        for index, model in enumerate(self._models):
            try:
                response = await self._client.aio.models.generate_content(
                    model=model,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        temperature=0,
                        response_mime_type="application/json",
                        response_schema=ExtractedReceipt,
                    ),
                )
            except errors.APIError as error:
                is_last = index == len(self._models) - 1
                if error.code in _FALLBACK_STATUS_CODES and not is_last:
                    logger.warning(
                        "Gemini model %s unavailable (%s), trying next", model, error.code
                    )
                    continue
                raise ExtractionError(f"Gemini request failed: {error}") from error
            return self._parse(response)
        raise AssertionError("unreachable")

    @staticmethod
    def _parse(response: types.GenerateContentResponse) -> ExtractedReceipt:
        if isinstance(response.parsed, ExtractedReceipt):
            return response.parsed
        try:
            return ExtractedReceipt.model_validate_json(response.text or "")
        except ValidationError as error:
            raise ExtractionError("Gemini returned an unexpected shape") from error
