import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.book import BookCreate, BookResponse, BookUpdate
from app.schemas.common import PaginatedResponse, PaginationMeta
from app.services import book_service

router = APIRouter(prefix="/books", tags=["Books"])


def _book_to_response(book, available_copies: int) -> BookResponse:
    return BookResponse(
        id=book.id,
        title=book.title,
        author=book.author,
        isbn=book.isbn,
        genre=book.genre,
        published_year=book.published_year,
        total_copies=book.total_copies,
        available_copies=available_copies,
        created_at=book.created_at,
        updated_at=book.updated_at,
    )


@router.get("", response_model=PaginatedResponse[BookResponse])
async def list_books(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: str | None = None,
    author: str | None = None,
    genre: str | None = None,
    available: bool | None = None,
    db: AsyncSession = Depends(get_db),
):
    items, total = await book_service.list_books(db, page, size, search, author, genre, available)
    return PaginatedResponse(
        data=[_book_to_response(b, avail) for b, avail in items],
        pagination=PaginationMeta(page=page, size=size, total=total, pages=math.ceil(total / size) or 1),
    )


@router.post("", response_model=BookResponse, status_code=201)
async def create_book(data: BookCreate, db: AsyncSession = Depends(get_db)):
    book, avail = await book_service.create_book(db, data)
    return _book_to_response(book, avail)


@router.get("/{book_id}", response_model=BookResponse)
async def get_book(book_id: int, db: AsyncSession = Depends(get_db)):
    book, avail = await book_service.get_book(db, book_id)
    return _book_to_response(book, avail)


@router.patch("/{book_id}", response_model=BookResponse)
async def update_book(book_id: int, data: BookUpdate, db: AsyncSession = Depends(get_db)):
    book, avail = await book_service.update_book(db, book_id, data)
    return _book_to_response(book, avail)


@router.delete("/{book_id}", status_code=204)
async def delete_book(book_id: int, db: AsyncSession = Depends(get_db)):
    await book_service.delete_book(db, book_id)
