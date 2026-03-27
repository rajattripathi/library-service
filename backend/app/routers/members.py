import math

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.common import PaginatedResponse, PaginationMeta
from app.schemas.loan import LoanDetailResponse, LoanStatus
from app.schemas.member import MemberCreate, MemberResponse, MemberUpdate
from app.services import member_service, loan_service

router = APIRouter(prefix="/members", tags=["Members"])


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


@router.get("", response_model=PaginatedResponse[MemberResponse])
async def list_members(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    members, total = await member_service.list_members(db, page, size)
    return PaginatedResponse(
        data=members,
        pagination=PaginationMeta(page=page, size=size, total=total, pages=math.ceil(total / size) or 1),
    )


@router.post("", response_model=MemberResponse, status_code=201)
async def create_member(data: MemberCreate, db: AsyncSession = Depends(get_db)):
    return await member_service.create_member(db, data)


@router.get("/{member_id}", response_model=MemberResponse)
async def get_member(member_id: int, db: AsyncSession = Depends(get_db)):
    return await member_service.get_member(db, member_id)


@router.patch("/{member_id}", response_model=MemberResponse)
async def update_member(member_id: int, data: MemberUpdate, db: AsyncSession = Depends(get_db)):
    return await member_service.update_member(db, member_id, data)


@router.delete("/{member_id}", status_code=204)
async def delete_member(member_id: int, db: AsyncSession = Depends(get_db)):
    await member_service.delete_member(db, member_id)


@router.get("/{member_id}/loans", response_model=PaginatedResponse[LoanDetailResponse])
async def get_member_loans(
    member_id: int,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    items, total = await loan_service.list_loans_for_member(db, member_id, page, size)
    return PaginatedResponse(
        data=[_loan_to_detail(loan, status) for loan, status in items],
        pagination=PaginationMeta(page=page, size=size, total=total, pages=math.ceil(total / size) or 1),
    )
