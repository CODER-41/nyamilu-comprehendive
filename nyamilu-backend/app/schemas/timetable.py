import uuid
from datetime import time

from pydantic import BaseModel, ConfigDict

from app.models.timetable import DayOfWeek


class TimetableEntryCreate(BaseModel):
    class_id: uuid.UUID
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    subject_id: uuid.UUID
    teacher_id: uuid.UUID | None = None


class TimetableEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    class_id: uuid.UUID
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    subject_id: uuid.UUID
    teacher_id: uuid.UUID | None
