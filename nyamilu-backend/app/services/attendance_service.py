"""
Business logic for attendance. See design.md section 4.3 and rules.md
R-16, R-17, R-18.
"""
import uuid
from datetime import date

from sqlalchemy.orm import Session

from app.models.attendance import Attendance, AttendanceStatus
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