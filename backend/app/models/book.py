from datetime import datetime, timezone

from sqlalchemy import BigInteger, CheckConstraint, DateTime, Index, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    author: Mapped[str] = mapped_column(Text, nullable=False)
    isbn: Mapped[str | None] = mapped_column(Text, unique=True, nullable=True)
    genre: Mapped[str | None] = mapped_column(Text, nullable=True)
    published_year: Mapped[int | None] = mapped_column(nullable=True)
    total_copies: Mapped[int] = mapped_column(nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)

    loans: Mapped[list["Loan"]] = relationship("Loan", back_populates="book")  # noqa: F821

    __table_args__ = (
        CheckConstraint("LENGTH(title) BETWEEN 1 AND 500", name="ck_books_title_len"),
        CheckConstraint(
            "LENGTH(author) BETWEEN 1 AND 300", name="ck_books_author_len"
        ),
        CheckConstraint(
            "published_year BETWEEN 1000 AND 2100", name="ck_books_year_range"
        ),
        CheckConstraint("total_copies >= 1", name="ck_books_copies_positive"),
        Index("idx_books_author", "author"),
        Index(
            "idx_books_active",
            "id",
            postgresql_where=func.text("deleted_at IS NULL"),
        ),
    )

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None

    def soft_delete(self) -> None:
        self.deleted_at = datetime.now(timezone.utc)
