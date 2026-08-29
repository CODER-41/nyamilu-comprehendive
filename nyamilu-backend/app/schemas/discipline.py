import uuid

from pydantic import BaseModel, ConfigDict, Field

from app.models.discipline import Severity


class DisciplineRecordCreate(BaseModel):
    learner_id: uuid.UUID
    category: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1)
    action_taken: str | None = None
    severity: Severity
    share_with_parent: bool | None = None


class DisciplineRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    learner_id: uuid.UUID
    category: str
    description: str
    action_taken: str | None
    severity: Severity
    share_with_parent: bool
    recorded_by: uuid.UUID
