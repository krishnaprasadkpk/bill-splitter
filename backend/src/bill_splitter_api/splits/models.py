from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Index, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from bill_splitter_api.db import Base


class Split(Base):
    """A bill saved to a user's account. The bill is stored as the app's own JSON document;
    the browser creates the ID, so saving the same split again updates this row."""

    __tablename__ = "splits"
    # Serves "this user's splits, newest first" without a sort.
    __table_args__ = (Index("ix_splits_user_id_updated_at", "user_id", "updated_at"),)

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    bill: Mapped[dict[str, Any]] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
