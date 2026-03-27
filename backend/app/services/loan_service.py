from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.exceptions import (
    AlreadyReturnedError,
    BookNotAvailableError,
    NotFoundError,
)
from app.models.book import Book
from app.models.loan import Loan
from app.models.member import Member
from app.schemas.loan import LoanStatus


def _compute_status(loan: Loan) -> LoanStatus:
    if loan.returned_at is not None:
        return LoanStatus.returned
    if loan.due_at < datetime.now(timezone.utc):
        return LoanStatus.overdue
    return LoanStatus.active


async def borrow_book(
    db: AsyncSession, book_id: int, member_id: int
) -> tuple[Loan, LoanStatus]:
    # Verify member exists
    member_result = await db.execute(
        select(Member).where(Member.id == member_id, Member.deleted_at.is_(None))
    )
    if member_result.scalar_one_or_none() is None:
        raise NotFoundError("Member", member_id)

    # Lock the book row (SELECT FOR UPDATE) — prevents race conditions
    book_result = await db.execute(
        select(Book)
        .where(Book.id == book_id, Book.deleted_at.is_(None))
        .with_for_update()
    )
    book = book_result.scalar_one_or_none()
    if book is None:
        raise NotFoundError("Book", book_id)

    # Count active loans for this book
    active_result = await db.execute(
        select(func.count()).where(
            Loan.book_id == book_id, Loan.returned_at.is_(None)
        )
    )
    active_count = active_result.scalar_one()

    if active_count >= book.total_copies:
        raise BookNotAvailableError()

    now = datetime.now(timezone.utc)
    loan = Loan(
        book_id=book_id,
        member_id=member_id,
        borrowed_at=now,
        due_at=now + timedelta(days=settings.loan_duration_days),
    )
    db.add(loan)
    await db.flush()
    await db.refresh(loan)
    return loan, _compute_status(loan)


async def return_book(db: AsyncSession, loan_id: int) -> tuple[Loan, LoanStatus]:
    result = await db.execute(select(Loan).where(Loan.id == loan_id))
    loan = result.scalar_one_or_none()
    if loan is None:
        raise NotFoundError("Loan", loan_id)
    if loan.returned_at is not None:
        raise AlreadyReturnedError()
    loan.returned_at = datetime.now(timezone.utc)
    await db.flush()
    return loan, _compute_status(loan)


async def get_loan(db: AsyncSession, loan_id: int) -> tuple[Loan, LoanStatus]:
    result = await db.execute(
        select(Loan)
        .options(selectinload(Loan.book), selectinload(Loan.member))
        .where(Loan.id == loan_id)
    )
    loan = result.scalar_one_or_none()
    if loan is None:
        raise NotFoundError("Loan", loan_id)
    return loan, _compute_status(loan)


async def list_loans(
    db: AsyncSession,
    page: int,
    size: int,
    member_id: int | None,
    book_id: int | None,
    status: str | None,
) -> tuple[list[tuple[Loan, LoanStatus]], int]:
    query = select(Loan).options(selectinload(Loan.book), selectinload(Loan.member))

    if member_id:
        query = query.where(Loan.member_id == member_id)
    if book_id:
        query = query.where(Loan.book_id == book_id)

    now = datetime.now(timezone.utc)
    if status == "active":
        query = query.where(Loan.returned_at.is_(None), Loan.due_at >= now)
    elif status == "returned":
        query = query.where(Loan.returned_at.is_not(None))
    elif status == "overdue":
        query = query.where(Loan.returned_at.is_(None), Loan.due_at < now)

    count_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = count_result.scalar_one()

    query = query.order_by(Loan.borrowed_at.desc()).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    loans = result.scalars().all()
    return [(loan, _compute_status(loan)) for loan in loans], total


async def list_loans_for_member(
    db: AsyncSession, member_id: int, page: int, size: int
) -> tuple[list[tuple[Loan, LoanStatus]], int]:
    # Confirm member exists
    member_result = await db.execute(
        select(Member).where(Member.id == member_id, Member.deleted_at.is_(None))
    )
    if member_result.scalar_one_or_none() is None:
        raise NotFoundError("Member", member_id)

    return await list_loans(db, page, size, member_id=member_id, book_id=None, status=None)


async def list_loans_for_book(
    db: AsyncSession, book_id: int, page: int, size: int
) -> tuple[list[tuple[Loan, LoanStatus]], int]:
    book_result = await db.execute(
        select(Book).where(Book.id == book_id, Book.deleted_at.is_(None))
    )
    if book_result.scalar_one_or_none() is None:
        raise NotFoundError("Book", book_id)

    return await list_loans(db, page, size, member_id=None, book_id=book_id, status=None)
