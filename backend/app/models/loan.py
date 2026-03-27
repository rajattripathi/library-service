from datetime import datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, Index, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Loan(Base):
    __tablename__ = "loans"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    book_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("books.id", ondelete="RESTRICT"), nullable=False
    )
    member_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("members.id", ondelete="RESTRICT"), nullable=False
    )
    borrowed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    due_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    returned_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    book: Mapped["Book"] = relationship("Book", back_populates="loans")  # noqa: F821
    member: Mapped["Member"] = relationship("Member", back_populates="loans")  # noqa: F821

    __table_args__ = (
        Index("idx_loans_book_id", "book_id"),
        Index("idx_loans_member_id", "member_id"),
        Index(
            "idx_loans_active",
            "book_id",
            postgresql_where=func.text("returned_at IS NULL"),
        ),
        Index(
            "idx_loans_overdue",
            "due_at",
            postgresql_where=func.text("returned_at IS NULL"),
        ),
    )

    @property
    def is_active(self) -> bool:
        return self.returned_at is None
