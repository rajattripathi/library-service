import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.common import PaginatedResponse, PaginationMeta
from app.schemas.loan import LoanCreate, LoanDetailResponse, LoanResponse, LoanStatus
from app.services import loan_service

router = APIRouter(prefix="/loans", tags=["Loans"])


def _loan_to_response(loan, status: LoanStatus) -> LoanResponse:
    return LoanResponse(
        id=loan.id,
        book_id=loan.book_id,
        member_id=loan.member_id,
        borrowed_at=loan.borrowed_at,
        due_at=loan.due_at,
        returned_at=loan.returned_at,
        status=status,
    )


def _loan_to_detail(loan, status: LoanStatus) -> LoanDetailResponse:
    return LoanDetailResponse(
        id=loan.id,
        book_id=loan.book_id,
        member_id=loan.member_id,
        borrowed_at=loan.borrowed_at,
        due_at=loan.due_at,
        returned_at=loan.returned_at,
        status=status,
        book_title=loan.book.title,
        book_author=loan.book.author,
        member_name=loan.member.name,
        member_email=loan.member.email,
    )


@router.post("", response_model=LoanResponse, status_code=201)
async def borrow_book(data: LoanCreate, db: AsyncSession = Depends(get_db)):
    loan, status = await loan_service.borrow_book(db, data.book_id, data.member_id)
    return _loan_to_response(loan, status)


@router.post("/{loan_id}/return", response_model=LoanResponse)
async def return_book(loan_id: int, db: AsyncSession = Depends(get_db)):
    loan, status = await loan_service.return_book(db, loan_id)
    return _loan_to_response(loan, status)


@router.get("", response_model=PaginatedResponse[LoanDetailResponse])
async def list_loans(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    member_id: int | None = None,
    book_id: int | None = None,
    status: str | None = Query(default=None, pattern="^(active|returned|overdue)$"),
    db: AsyncSession = Depends(get_db),
):
    items, total = await loan_service.list_loans(db, page, size, member_id, book_id, status)
    return PaginatedResponse(
        data=[_loan_to_detail(loan, st) for loan, st in items],
        pagination=PaginationMeta(page=page, size=size, total=total, pages=math.ceil(total / size) or 1),
    )


@router.get("/{loan_id}", response_model=LoanDetailResponse)
async def get_loan(loan_id: int, db: AsyncSession = Depends(get_db)):
    loan, status = await loan_service.get_loan(db, loan_id)
    return _loan_to_detail(loan, status)
