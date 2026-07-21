"""
discipline_records table. See schema.md 2.14. share_with_parent defaults from
severity per rules.md R-20, computed server-side in the service layer.
"""
import enum
import uuid

from sqlalchemy import String, Text, Enum, Boolean, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin


class Severity(str, enum.Enum):
    minor = "minor"
    moderate = "moderate"
    severe = "severe"


class DisciplineRecord(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "discipline_records"

    learner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("learners.id"))
    category: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    action_taken: Mapped[str | None] = mapped_column(Text, nullable=True)
    severity: Mapped[Severity] = mapped_column(Enum(Severity), nullable=False)
    share_with_parent: Mapped[bool] = mapped_column(Boolean, nullable=False)
    recorded_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
