import uuid
from pydantic import BaseModel, ConfigDict, Field

from app.models.academics import AssessmentType, CBCLevel
from app.models.class_ import GradeLevel


class SubjectCreate(BaseModel):
    name: str
    grade_level: GradeLevel


class SubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    name: str
    grade_level: GradeLevel


class AssessmentCreate(BaseModel):
    learner_id: uuid.UUID
    subject_id: uuid.UUID
    term: str
    assessment_type: AssessmentType
    score: float = Field(ge=0, le=100)  # rules.md R-7
    teacher_remarks: str | None = None
    head_remarks: str | None = None


class AssessmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    learner_id: uuid.UUID
    subject_id: uuid.UUID
    term: str
    assessment_type: AssessmentType
    score: float
    cbc_level: CBCLevel  # always server-computed — rules.md R-8
    teacher_remarks: str | None
    head_remarks: str | None
    recorded_by: uuid.UUID


class ReportCardEntry(BaseModel):
    subject_name: str
    score: float | None
    cbc_level: CBCLevel | None
    teacher_remarks: str | None


class ReportCardOut(BaseModel):
    """
    Read-model per design.md section 4.4 — aggregates a learner's term
    assessments for eventual PDF rendering. Missing subjects show as None
    (blank), never as a 0 score — rules.md R-10.
    """
    learner_id: uuid.UUID
    term: str
    entries: list[ReportCardEntry]