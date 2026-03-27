from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class LoanStatus(str, Enum):
    active = "active"
    returned = "returned"
    overdue = "overdue"


class LoanCreate(BaseModel):
    book_id: int
    member_id: int


class LoanResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    book_id: int
    member_id: int
    borrowed_at: datetime
    due_at: datetime
    returned_at: datetime | None
    status: LoanStatus


class LoanDetailResponse(LoanResponse):
    book_title: str
    book_author: str
    member_name: str
    member_email: str
