
"""
Attendance module router. See PRD.md FR-8..FR-10, design.md section 4.3,
rules.md R-16..R-18.
"""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_class_access, get_accessible_learner
from app.models.user import User
from app.models.learner import Learner
from app.schemas.attendance import AttendanceMarkRequest, AttendanceOut
from app.services import attendance_service

router = APIRouter(prefix="/api/v1/attendance", tags=["attendance"])


@router.post(
    "/classes/{class_id}",
    response_model=list[AttendanceOut],
)
def mark_attendance(
    class_id: uuid.UUID,
    payload: AttendanceMarkRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_class_access),
):
    # require_class_access already confirmed this user (admin, or the
    # class's assigned teacher) is allowed to mark attendance for this
    # class (rules.md R-17).
    return attendance_service.mark_attendance(db, class_id, payload, recorded_by=user.id)


@router.get(
    "/classes/{class_id}",
    response_model=list[AttendanceOut],
)
def get_class_attendance(
    class_id: uuid.UUID,
    on_date: date = Query(..., alias="date"),
    db: Session = Depends(get_db),
    user: User = Depends(require_class_access),
):
    return attendance_service.get_class_attendance(db, class_id, on_date)


@router.get(
    "/learners/{learner_id}",
    response_model=list[AttendanceOut],
)
def get_learner_attendance(
    learner: Learner = Depends(get_accessible_learner),
    db: Session = Depends(get_db),
):
    # get_accessible_learner already enforced R-1 (parent owns this child)
    # and R-2 (teacher owns this learner's class) — same ownership rules
    # apply to viewing attendance history as to viewing the learner itself.
    return attendance_service.get_learner_attendance(db, learner.id)