"""
classes + teacher_classes tables. See schema.md 2.3 / 2.4.
"""
import enum
import uuid

from sqlalchemy import String, Enum, ForeignKey, Boolean, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin


class GradeLevel(str, enum.Enum):
    PP1 = "PP1"
    PP2 = "PP2"
    G1 = "G1"
    G2 = "G2"
    G3 = "G3"
    G4 = "G4"
    G5 = "G5"
    G6 = "G6"
    G7 = "G7"
    G8 = "G8"
    G9 = "G9"


class ClassStatus(str, enum.Enum):
    active = "active"
    archived = "archived"


class SchoolClass(UUIDPKMixin, Base):
    __tablename__ = "classes"

    grade_level: Mapped[GradeLevel] = mapped_column(Enum(GradeLevel), nullable=False)
    stream_label: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[ClassStatus] = mapped_column(Enum(ClassStatus), default=ClassStatus.active)


class TeacherClass(UUIDPKMixin, Base):
    __tablename__ = "teacher_classes"
    __table_args__ = (UniqueConstraint("teacher_id", "class_id"),)

    teacher_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    class_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("classes.id"))
    is_class_teacher: Mapped[bool] = mapped_column(Boolean, default=False)
