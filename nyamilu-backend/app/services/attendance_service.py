"""
Business logic for attendance. See design.md section 4.3 and rules.md
R-16, R-17, R-18.
"""
import uuid
from datetime import date

from sqlalchemy.orm import Session

from app.models.attendance import Attendance, AttendanceStatus
from app.models.learner import Learner, LearnerStatus
from app.schemas.attendance import AttendanceMarkRequest
from app.tasks.notifications import notify_absence


def mark_attendance(
    db: Session,
    class_id: uuid.UUID,
    payload: AttendanceMarkRequest,
    recorded_by: uuid.UUID,
) -> list[Attendance]:
    """
    Upserts one row per (learner, date) — a second submission for the same
    pair is a correction, not a duplicate (rules.md R-16). Any entry marked
    'absent' enqueues a notification job rather than sending inline, so the
    request stays fast even for a full class (rules.md R-18, design.md 4.3).
    """
    learner_ids = {entry.learner_id for entry in payload.entries}
    learners = (
        db.query(Learner)
        .filter(
            Learner.id.in_(learner_ids),
            Learner.class_id == class_id,
            Learner.status == LearnerStatus.active,
        )
        .all()
    )
    if len(learners) != len(learner_ids):
        raise ValueError("Every attendance entry must be an active learner in this class.")

    results = []
    for entry in payload.entries:
        existing = (
            db.query(Attendance)
            .filter_by(learner_id=entry.learner_id, date=payload.date)
            .first()
        )
        if existing:
            existing.status = entry.status
            existing.recorded_by = recorded_by
            existing.class_id = class_id
            row = existing
        else:
            row = Attendance(
                learner_id=entry.learner_id,
                class_id=class_id,
                date=payload.date,
                status=entry.status,
                recorded_by=recorded_by,
            )
            db.add(row)
        results.append(row)

    db.commit()
    for row in results:
        db.refresh(row)

    # Enqueue notifications after commit, so a queue failure never rolls
    # back attendance that was actually recorded successfully.
    for row in results:
        if row.status == AttendanceStatus.absent:
            notify_absence.delay(learner_id=str(row.learner_id), date=str(row.date))

    return results


def get_class_attendance(db: Session, class_id: uuid.UUID, on_date: date) -> list[Attendance]:
    return db.query(Attendance).filter_by(class_id=class_id, date=on_date).all()


def get_learner_attendance(db: Session, learner_id: uuid.UUID) -> list[Attendance]:
    return (
        db.query(Attendance)
        .filter_by(learner_id=learner_id)
        .order_by(Attendance.date.desc())
        .all()
    )


def get_attendance_summary(db: Session, on_date: date, class_id: uuid.UUID | None) -> dict:
    """
    Present/absent/late counts for a single date — school-wide (class_id
    None) or scoped to one class. Access-control for who may call this at
    which scope is enforced in the router, not here.
    """
    query = db.query(Attendance).filter(Attendance.date == on_date)
    if class_id:
        query = query.filter(Attendance.class_id == class_id)
    rows = query.all()
    return {
        "date": on_date,
        "class_id": class_id,
        "present": sum(1 for r in rows if r.status == AttendanceStatus.present),
        "absent": sum(1 for r in rows if r.status == AttendanceStatus.absent),
        "late": sum(1 for r in rows if r.status == AttendanceStatus.late),
        "total": len(rows),
    }
