import uuid

from sqlalchemy.orm import Session

from app.models.class_ import TeacherClass
from app.models.discipline import DisciplineRecord, Severity
from app.models.learner import Learner, LearnerGuardian
from app.models.user import User, UserRole
from app.schemas.discipline import DisciplineRecordCreate


def create_record(
    db: Session, data: DisciplineRecordCreate, recorded_by: uuid.UUID
) -> DisciplineRecord:
    share_with_parent = data.share_with_parent
    if share_with_parent is None:
        share_with_parent = data.severity in (Severity.moderate, Severity.severe)
    record = DisciplineRecord(
        learner_id=data.learner_id,
        category=data.category,
        description=data.description,
        action_taken=data.action_taken,
        severity=data.severity,
        share_with_parent=share_with_parent,
        recorded_by=recorded_by,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_records(db: Session, user: User) -> list[DisciplineRecord]:
    query = db.query(DisciplineRecord)
    if user.role == UserRole.admin:
        return query.order_by(DisciplineRecord.created_at.desc()).all()
    if user.role == UserRole.teacher:
        class_ids = db.query(TeacherClass.class_id).filter_by(teacher_id=user.id)
        return (
            query.join(Learner, Learner.id == DisciplineRecord.learner_id)
            .filter(Learner.class_id.in_(class_ids))
            .order_by(DisciplineRecord.created_at.desc())
            .all()
        )
    if user.role == UserRole.parent:
        learner_ids = db.query(LearnerGuardian.learner_id).filter_by(guardian_id=user.id)
        return (
            query.filter(
                DisciplineRecord.learner_id.in_(learner_ids),
                DisciplineRecord.share_with_parent.is_(True),
            )
            .order_by(DisciplineRecord.created_at.desc())
            .all()
        )
    return []
