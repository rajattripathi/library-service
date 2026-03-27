from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class MemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=300)
    email: EmailStr
    phone: str | None = None


class MemberUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=300)
    email: EmailStr | None = None
    phone: str | None = None


class MemberResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    name: str
    email: str
    phone: str | None
    joined_at: datetime
    created_at: datetime
    updated_at: datetime
