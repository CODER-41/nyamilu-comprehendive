"""
learners + learner_guardians tables. See schema.md 2.5 / 2.6.
"""
import enum
import uuid
from datetime import date

from sqlalchemy import String, Date, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin


class LearnerStatus(str, enum.Enum):
    active = "active"
    withdrawn = "withdrawn"
    graduated = "graduated"


class Learner(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "learners"

    admission_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String, nullable=False)
    date_of_birth: Mapped[date] = mapped_column(Date, nullable=False)
    class_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("classes.id"))
    status: Mapped[LearnerStatus] = mapped_column(Enum(LearnerStatus), default=LearnerStatus.active)


class LearnerGuardian(UUIDPKMixin, Base):
    __tablename__ = "learner_guardians"
    __table_args__ = (UniqueConstraint("learner_id", "guardian_id"),)

    learner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("learners.id"))
    guardian_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    relationship: Mapped[str | None] = mapped_column(String, nullable=True)
