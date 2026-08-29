"""
Business logic for learners/learner_guardians. See design.md section 1 and
rules.md R-28, R-30, R-31 for the rules enforced here.
"""
import uuid

from sqlalchemy.orm import Session

from app.models.learner import Learner, LearnerGuardian, LearnerStatus
from app.models.class_ import SchoolClass, TeacherClass
from app.models.user import User, UserRole
from app.schemas.learner import LearnerCreate


class DuplicateAdmissionNumberError(Exception):
    pass


class InvalidLearnerRelationError(Exception):
    pass


def create_learner(db: Session, data: LearnerCreate) -> Learner:
    if db.get(SchoolClass, data.class_id) is None:
        raise InvalidLearnerRelationError("class_id must identify an existing class.")
    existing = db.query(Learner).filter_by(admission_number=data.admission_number).first()
    if existing:
        # rules.md R-31 applies to bulk import; the same uniqueness rule
        # applies to single-record creation via schema.md's UNIQUE constraint —
        # this check gives a clean 409 instead of surfacing a raw DB error.
        raise DuplicateAdmissionNumberError(
            f"Admission number '{data.admission_number}' is already in use."
        )
    obj = Learner(
        admission_number=data.admission_number,
        full_name=data.full_name,
        date_of_birth=data.date_of_birth,
        class_id=data.class_id,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def list_all_active(db: Session) -> list[Learner]:
    """Admin/Bursar view — bio data across the whole school (rules.md R-3)."""
    return db.query(Learner).filter(Learner.status == LearnerStatus.active).all()


def list_for_teacher(db: Session, teacher_id: uuid.UUID) -> list[Learner]:
    class_ids = [
        row.class_id for row in db.query(TeacherClass).filter_by(teacher_id=teacher_id).all()
    ]
    if not class_ids:
        return []
    return (
        db.query(Learner)
        .filter(Learner.class_id.in_(class_ids), Learner.status == LearnerStatus.active)
        .all()
    )


def list_for_parent(db: Session, parent_id: uuid.UUID) -> list[Learner]:
    learner_ids = [
        row.learner_id for row in db.query(LearnerGuardian).filter_by(guardian_id=parent_id).all()
    ]
    if not learner_ids:
        return []
    return db.query(Learner).filter(Learner.id.in_(learner_ids)).all()


def withdraw_learner(db: Session, learner: Learner) -> Learner:
    """Soft-delete only — rules.md R-30. Historical records stay queryable."""
    learner.status = LearnerStatus.withdrawn
    db.commit()
    db.refresh(learner)
    return learner


def link_guardian(
    db: Session, learner_id: uuid.UUID, guardian_id: uuid.UUID, relationship: str | None
) -> LearnerGuardian:
    if db.get(Learner, learner_id) is None:
        raise InvalidLearnerRelationError("Learner not found.")
    guardian = db.get(User, guardian_id)
    if guardian is None or guardian.role != UserRole.parent:
        raise InvalidLearnerRelationError("guardian_id must identify an existing parent.")
    if db.query(LearnerGuardian).filter_by(learner_id=learner_id, guardian_id=guardian_id).first():
        raise InvalidLearnerRelationError("This guardian is already linked to the learner.")
    link = LearnerGuardian(learner_id=learner_id, guardian_id=guardian_id, relationship=relationship)
    db.add(link)
    db.commit()
    db.refresh(link)
    return link
