from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints

# Same rule as the frontend's isValidUpiId (case-insensitive): handle@bank, e.g. krish.k@okaxis.
UPI_ID_PATTERN = r"(?i)^[a-z0-9][a-z0-9._-]{1,255}@[a-z][a-z0-9]{1,63}$"

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
Password = Annotated[str, Field(min_length=8, max_length=128)]
UpiId = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, pattern=UPI_ID_PATTERN)
]


class SignupRequest(BaseModel):
    name: Name
    email: EmailStr
    password: Password


class LoginRequest(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(max_length=128)]


class ProfileUpdate(BaseModel):
    """Only the fields sent are changed. Send `upi_id: null` to remove it."""

    name: Name | None = None
    upi_id: UpiId | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    email: str
    upi_id: str | None
