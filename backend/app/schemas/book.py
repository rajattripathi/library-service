import re
from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class BookCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    author: str = Field(..., min_length=1, max_length=300)
    isbn: str | None = Field(default=None)
    genre: str | None = None
    published_year: int | None = Field(default=None, ge=1000, le=2100)
    total_copies: int = Field(default=1, ge=1)

    @field_validator("isbn")
    @classmethod
    def validate_isbn(cls, v: str | None) -> str | None:
        if v is None:
            return v
        cleaned = re.sub(r"[-\s]", "", v)
        if not re.match(r"^\d{10}(\d{3})?$", cleaned):
            raise ValueError("ISBN must be a valid ISBN-10 or ISBN-13 format.")
        return v


class BookUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=500)
    author: str | None = Field(default=None, min_length=1, max_length=300)
    isbn: str | None = None
    genre: str | None = None
    published_year: int | None = Field(default=None, ge=1000, le=2100)
    total_copies: int | None = Field(default=None, ge=1)


class BookResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    title: str
    author: str
    isbn: str | None
    genre: str | None
    published_year: int | None
    total_copies: int
    available_copies: int
    created_at: datetime
    updated_at: datetime
