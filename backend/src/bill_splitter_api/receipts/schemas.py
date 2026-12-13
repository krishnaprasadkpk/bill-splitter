from enum import StrEnum

from pydantic import BaseModel, Field


class LineKind(StrEnum):
    ITEM = "item"
    TAX = "tax"
    SERVICE_CHARGE = "service-charge"
    DISCOUNT = "discount"
    TIP = "tip"
    FEE = "fee"


# --- What the AI model is asked to return: amounts in rupees, as printed. ---


class ExtractedLine(BaseModel):
    kind: LineKind
    label: str = Field(description="Item or charge name, without quantity, rate or serial number.")
    amount: float = Field(description="Line total in rupees (quantity x rate for items).")


class ExtractedReceipt(BaseModel):
    is_receipt: bool = Field(description="False if the image is not a bill or receipt.")
    lines: list[ExtractedLine]
    total: float | None = Field(description="Final amount payable in rupees, or null if unclear.")


# --- What the API returns: amounts in integer paise, matching the frontend's money model. ---


class ReceiptLine(BaseModel):
    kind: LineKind
    label: str
    amount: int = Field(gt=0, description="Always positive paise; `kind` says how it applies.")


class ScannedReceipt(BaseModel):
    lines: list[ReceiptLine]
    total: int | None = Field(description="Grand total in paise, used to check the scan.")
