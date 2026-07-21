import uuid
from datetime import date
from pydantic import BaseModel, ConfigDict

from app.models.learner import LearnerStatus


class LearnerCreate(BaseModel):
    admission_number: str
    full_name: str
    date_of_birth: date
    class_id: uuid.UUID


class LearnerOut(BaseModel):
    """
    Single schema for all roles that can reach a learner record via
    get_accessible_learner — ownership scoping (rules.md R-1, R-2) already
    restricts *which* learners a teacher/parent can see, so no field-level
    trimming is needed at this level. Field-level restriction matters in the
    fees/academics/discipline modules instead (rules.md R-3, R-4), where a
    bursar or teacher might see a learner they're NOT restricted from, but
    still shouldn't see certain fields (grades, fee data) — see design.md
    section 1.
    """
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    admission_number: str
    full_name: str
    date_of_birth: date
    class_id: uuid.UUID
    status: LearnerStatus


class GuardianLinkCreate(BaseModel):
    guardian_id: uuid.UUID
    relationship: str | None = None