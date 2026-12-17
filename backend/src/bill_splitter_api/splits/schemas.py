import json
from datetime import datetime
from typing import Annotated, Any

from fastapi import Path
from pydantic import BaseModel, ConfigDict, JsonValue, field_validator

# Browser-made IDs: UUIDs, or 32 hex characters on pages without crypto.randomUUID.
SplitId = Annotated[str, Path(pattern=r"^[A-Za-z0-9-]{1,64}$")]

MAX_BILL_BYTES = 64_000


class SplitIn(BaseModel):
    # The frontend owns the bill's shape (and checks it when loading), so the API stores the
    # document as is and only guards against abuse: it must be a JSON object of sensible size.
    bill: dict[str, JsonValue]

    @field_validator("bill")
    @classmethod
    def limit_size(cls, bill: dict[str, JsonValue]) -> dict[str, JsonValue]:
        if len(json.dumps(bill).encode()) > MAX_BILL_BYTES:
            raise ValueError("Bill is too large.")
        return bill


class SplitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    bill: dict[str, Any]
    updated_at: datetime
