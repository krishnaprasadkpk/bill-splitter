from fastapi import APIRouter, status
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert

from bill_splitter_api.accounts.router import CurrentUser
from bill_splitter_api.db import SessionDep

from .models import Split
from .schemas import SplitId, SplitIn, SplitOut

router = APIRouter(prefix="/api/splits", tags=["splits"])

MAX_LISTED = 20


@router.get("")
async def list_splits(user: CurrentUser, session: SessionDep) -> list[SplitOut]:
    """The signed-in user's most recently changed splits, newest first."""
    splits = await session.scalars(
        select(Split)
        .where(Split.user_id == user.id)
        .order_by(Split.updated_at.desc())
        .limit(MAX_LISTED)
    )
    return [SplitOut.model_validate(split) for split in splits]


@router.put("/{split_id}")
async def save_split(
    split_id: SplitId, body: SplitIn, user: CurrentUser, session: SessionDep
) -> SplitOut:
    """Creates or replaces a split (an upsert), so saving again is safe to retry."""
    statement = (
        insert(Split)
        .values(user_id=user.id, id=split_id, bill=body.bill)
        .on_conflict_do_update(
            index_elements=[Split.user_id, Split.id],
            # clock_timestamp, not now(): now() is fixed per transaction.
            set_={"bill": body.bill, "updated_at": func.clock_timestamp()},
        )
        .returning(Split)
    )
    split = await session.scalar(statement)
    await session.commit()
    return SplitOut.model_validate(split)


@router.delete("/{split_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_split(split_id: SplitId, user: CurrentUser, session: SessionDep) -> None:
    # Deleting a split that is already gone still succeeds, so retries are harmless.
    await session.execute(delete(Split).where(Split.user_id == user.id, Split.id == split_id))
    await session.commit()
