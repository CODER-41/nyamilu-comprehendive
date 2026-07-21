"""
fee_structures, payments, learner_balances, receipts tables. See schema.md 2.10-2.13.
Balance is derived, never edited directly — see rules.md R-13.
"""
import enum
import uuid

from sqlalchemy import String, Numeric, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin


class PaymentMethod(str, enum.Enum):
    cash = "cash"
    mpesa = "mpesa"
    bank = "bank"


class FeeStructure(UUIDPKMixin, Base):
    __tablename__ = "fee_structures"
    __table_args__ = (UniqueConstraint("class_id", "term"),)

    class_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("classes.id"))
    term: Mapped[str] = mapped_column(String, nullable=False)
    amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))


class Payment(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "payments"

    learner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("learners.id"))
    term: Mapped[str] = mapped_column(String, nullable=False)
    amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    method: Mapped[PaymentMethod] = mapped_column(Enum(PaymentMethod), nullable=False)
    reference_number: Mapped[str | None] = mapped_column(String, nullable=True)
    recorded_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))


class LearnerBalance(Base):
    __tablename__ = "learner_balances"

    learner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("learners.id"), primary_key=True
    )
    term: Mapped[str] = mapped_column(String, primary_key=True)
    balance: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)


class Receipt(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "receipts"

    payment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("payments.id"), unique=True
    )
    receipt_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    pdf_url: Mapped[str | None] = mapped_column(String, nullable=True)
