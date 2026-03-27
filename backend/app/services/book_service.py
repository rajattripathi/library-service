import math
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from sqlalchemy.exc import IntegrityError

from app.exceptions import BookHasActiveLoansError, DuplicateISBNError, NotFoundError
from app.models.loan import Loan
from app.models.book import Book
from app.schemas.book import BookCreate, BookUpdate


async def _get_active_book_or_404(db: AsyncSession, book_id: int) -> Book:
    result = await db.execute(
        select(Book).where(Book.id == book_id, Book.deleted_at.is_(None))
    )
    book = result.scalar_one_or_none()
    if book is None:
        raise NotFoundError("Book", book_id)
    return book


async def _count_active_loans(db: AsyncSession, book_id: int) -> int:
    result = await db.execute(
        select(func.count()).where(Loan.book_id == book_id, Loan.returned_at.is_(None))
    )
    return result.scalar_one()


async def create_book(db: AsyncSession, data: BookCreate) -> tuple[Book, int]:
    book = Book(**data.model_dump())
    db.add(book)
    try:
        await db.flush()
    except IntegrityError as e:
        await db.rollback()
        if data.isbn and "isbn" in str(e.orig).lower():
            raise DuplicateISBNError(data.isbn)
        raise
    await db.refresh(book)
    return book, book.total_copies


async def get_book(db: AsyncSession, book_id: int) -> tuple[Book, int]:
    book = await _get_active_book_or_404(db, book_id)
    active = await _count_active_loans(db, book_id)
    return book, book.total_copies - active


async def list_books(
    db: AsyncSession,
    page: int,
    size: int,
    search: str | None,
    author: str | None,
    genre: str | None,
    available: bool | None,
) -> tuple[list[tuple[Book, int]], int]:
    query = select(Book).where(Book.deleted_at.is_(None))

    if search:
        query = query.where(Book.title.ilike(f"%{search}%"))
    if author:
        query = query.where(Book.author.ilike(f"%{author}%"))
    if genre:
        query = query.where(Book.genre.ilike(f"%{genre}%"))

    count_result = await db.execute(select(func.count()).select_from(query.subquery()))
    total = count_result.scalar_one()

    query = query.order_by(Book.title).offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    books = result.scalars().all()

    items = []
    for book in books:
        active = await _count_active_loans(db, book.id)
        avail = book.total_copies - active
        if available and avail <= 0:
            continue
        items.append((book, avail))

    return items, total


async def update_book(db: AsyncSession, book_id: int, data: BookUpdate) -> tuple[Book, int]:
    book = await _get_active_book_or_404(db, book_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(book, field, value)
    book.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(book)
    active = await _count_active_loans(db, book_id)
    return book, book.total_copies - active


async def delete_book(db: AsyncSession, book_id: int) -> None:
    book = await _get_active_book_or_404(db, book_id)
    active = await _count_active_loans(db, book_id)
    if active > 0:
        raise BookHasActiveLoansError()
    book.soft_delete()
