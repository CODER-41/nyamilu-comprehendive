"""
Business logic for subjects/assessments. See design.md section 4.4 and
rules.md R-7..R-10.
"""
import uuid

from sqlalchemy.orm import Session

from app.models.academics import Subject, Assessment, CBCLevel
from app.models.class_ import GradeLevel, SchoolClass
from app.models.learner import Learner
from app.schemas.academics import SubjectCreate, AssessmentCreate, ReportCardOut, ReportCardEntry


def compute_cbc_level(score: float) -> CBCLevel:
    """
    Fixed CBC bands — rules.md R-8. This is the ONLY place a score becomes
    a CBC level; never accept cbc_level as client input anywhere else.
    """
    if score >= 80:
        return CBCLevel.EE
    if score >= 50:
        return CBCLevel.ME
    if score >= 30:
        return CBCLevel.AE
    return CBCLevel.BE


def create_subject(db: Session, data: SubjectCreate) -> Subject:
    obj = Subject(name=data.name, grade_level=data.grade_level)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def list_subjects(db: Session, grade_level: GradeLevel | None) -> list[Subject]:
    query = db.query(Subject)
    if grade_level:
        query = query.filter(Subject.grade_level == grade_level)
    return query.all()


def submit_assessment(db: Session, data: AssessmentCreate, recorded_by: uuid.UUID) -> Assessment:
    """
    Upserts on (learner, subject, term, assessment_type) — a resubmission
    updates the existing record rather than erroring (rules.md R-9).
    """
    existing = (
        db.query(Assessment)
        .filter_by(
            learner_id=data.learner_id,
            subject_id=data.subject_id,
            term=data.term,
            assessment_type=data.assessment_type,
        )
        .first()
    )
    cbc_level = compute_cbc_level(data.score)

    if existing:
        existing.score = data.score
        existing.cbc_level = cbc_level
        existing.teacher_remarks = data.teacher_remarks
        existing.head_remarks = data.head_remarks
        existing.recorded_by = recorded_by
        row = existing
    else:
        row = Assessment(
            learner_id=data.learner_id,
            subject_id=data.subject_id,
            term=data.term,
            assessment_type=data.assessment_type,
            score=data.score,
            cbc_level=cbc_level,
            teacher_remarks=data.teacher_remarks,
            head_remarks=data.head_remarks,
            recorded_by=recorded_by,
        )
        db.add(row)

    db.commit()
    db.refresh(row)
    return row


def get_report_card(db: Session, learner: Learner, term: str) -> ReportCardOut:
    """
    Aggregates all subjects for the learner's grade level, filling in
    whatever assessments exist for the given term — subjects with no
    assessment yet show as None/blank (rules.md R-10), never as a zero.
    """
    school_class = db.get(SchoolClass, learner.class_id)
    subjects = db.query(Subject).filter_by(grade_level=school_class.grade_level).all()
    assessments = (
        db.query(Assessment).filter_by(learner_id=learner.id, term=term).all()
    )
    by_subject_id = {a.subject_id: a for a in assessments}

    entries = []
    for subject in subjects:
        assessment = by_subject_id.get(subject.id)
        entries.append(
            ReportCardEntry(
                subject_name=subject.name,
                score=float(assessment.score) if assessment else None,
                cbc_level=assessment.cbc_level if assessment else None,
                teacher_remarks=assessment.teacher_remarks if assessment else None,
            )
        )

    return ReportCardOut(learner_id=learner.id, term=term, entries=entries)