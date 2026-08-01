
import uuid
from pydantic import BaseModel, ConfigDict
from app.models.class_ import GradeLevel, ClassStatus
from app.schemas.user import UserOut


class ClassCreate(BaseModel):
    grade_level: GradeLevel
    stream_label: str | None = None


class ClassOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    grade_level: GradeLevel
    stream_label: str | None
    status: ClassStatus
    class_teacher: UserOut | None = None


class TeacherClassAssign(BaseModel):
    teacher_id: uuid.UUID
    class_id: uuid.UUID
    is_class_teacher: bool = False