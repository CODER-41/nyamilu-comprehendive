import uuid
from datetime import date
from pydantic import BaseModel, ConfigDict
from app.models.attendance import AttendanceStatus


class AttendanceMarkItem(BaseModel):
    learner_id: uuid.UUID
    status: AttendanceStatus


class AttendanceMarkRequest(BaseModel):
    """
    Bulk mark for a whole class in one call — this is the teacher's actual
    daily workflow (design.md section 4.3), not one row at a time.
    """
    date: date
    entries: list[AttendanceMarkItem]


class AttendanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    learner_id: uuid.UUID
    class_id: uuid.UUID
    date: date
    status: AttendanceStatus
    recorded_by: uuid.UUID


class AttendanceSummaryOut(BaseModel):
    date: date
    class_id: uuid.UUID | None
    present: int
    absent: int
    late: int
    total: int
