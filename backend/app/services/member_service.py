from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import DuplicateEmailError, MemberHasActiveLoansError, NotFoundError
from app.models.loan import Loan
from app.models.member import Member
from app.schemas.member import MemberCreate, MemberUpdate


async def _get_active_member_or_404(db: AsyncSession, member_id: int) -> Member:
    result = await db.execute(
        select(Member).where(Member.id == member_id, Member.deleted_at.is_(None))
    )
    member = result.scalar_one_or_none()
    if member is None:
        raise NotFoundError("Member", member_id)
    return member


async def create_member(db: AsyncSession, data: MemberCreate) -> Member:
    member = Member(**data.model_dump())
    db.add(member)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        raise DuplicateEmailError(data.email)
    await db.refresh(member)
    return member


async def get_member(db: AsyncSession, member_id: int) -> Member:
    return await _get_active_member_or_404(db, member_id)


async def list_members(
    db: AsyncSession, page: int, size: int
) -> tuple[list[Member], int]:
    query = select(Member).where(Member.deleted_at.is_(None))
    count_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = count_result.scalar_one()
    query = query.order_by(Member.name).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    return list(result.scalars().all()), total


async def update_member(
    db: AsyncSession, member_id: int, data: MemberUpdate
) -> Member:
    member = await _get_active_member_or_404(db, member_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(member, field, value)
    member.updated_at = datetime.now(timezone.utc)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        raise DuplicateEmailError(data.email or "")
    await db.refresh(member)
    return member


async def delete_member(db: AsyncSession, member_id: int) -> None:
    member = await _get_active_member_or_404(db, member_id)
    active_result = await db.execute(
        select(func.count()).where(
            Loan.member_id == member_id, Loan.returned_at.is_(None)
        )
    )
    if active_result.scalar_one() > 0:
        raise MemberHasActiveLoansError()
    member.soft_delete()
