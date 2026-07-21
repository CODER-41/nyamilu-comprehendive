"""
subjects + assessments tables. See schema.md 2.7 / 2.9.
CBC band (EE/ME/AE/BE) must be computed server-side in the service layer — see
rules.md R-8. Never accept cbc_level as client input.
"""
import enum
import uuid

from sqlalchemy import String, Numeric, Enum, ForeignKey, UniqueConstraint, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin
from app.models.class_ import GradeLevel


class AssessmentType(str, enum.Enum):
    continuous = "continuous"
    terminal = "terminal"


class CBCLevel(str, enum.Enum):
    EE = "EE"
    ME = "ME"
    AE = "AE"
    BE = "BE"


class Subject(UUIDPKMixin, Base):
    __tablename__ = "subjects"

    name: Mapped[str] = mapped_column(String, nullable=False)
    grade_level: Mapped[GradeLevel] = mapped_column(Enum(GradeLevel), nullable=False)


class Assessment(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "assessments"
    __table_args__ = (
        UniqueConstraint("learner_id", "subject_id", "term", "assessment_type"),
    )

    learner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("learners.id"))
    subject_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("subjects.id"))
    term: Mapped[str] = mapped_column(String, nullable=False)
    assessment_type: Mapped[AssessmentType] = mapped_column(Enum(AssessmentType), nullable=False)
    score: Mapped[float] = mapped_column(Numeric(5, 2), nullable=False)
    cbc_level: Mapped[CBCLevel] = mapped_column(Enum(CBCLevel), nullable=False)
    teacher_remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    head_remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    recorded_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
