"""
Attendance module router. See PRD.md FR-8..FR-10, design.md section 4.3,
rules.md R-16..R-18.
"""
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_class_access, get_accessible_learner
from app.models.class_ import TeacherClass
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.schemas.attendance import AttendanceMarkRequest, AttendanceOut, AttendanceSummaryOut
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
    try:
        return attendance_service.mark_attendance(db, class_id, payload, recorded_by=user.id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"error": {"code": "INVALID_ATTENDANCE_ENTRIES", "message": str(exc)}},
        )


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


@router.get("/summary", response_model=AttendanceSummaryOut)
def get_attendance_summary(
    on_date: date = Query(..., alias="date"),
    class_id: uuid.UUID | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    School-wide (no class_id) is admin-only. Scoped to one class is
    admin or that class's assigned teacher — same ownership rule as
    require_class_access, reimplemented here as a plain check since
    class_id is an optional query param rather than a path param and
    can't be wired up as that dependency directly.
    """
    forbidden = HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this resource."}},
    )

    if class_id is not None:
        if user.role == UserRole.admin:
            pass
        elif user.role == UserRole.teacher:
            owns_class = (
                db.query(TeacherClass)
                .filter_by(teacher_id=user.id, class_id=class_id)
                .first()
            )
            if not owns_class:
                raise forbidden
        else:
            raise forbidden
    else:
        if user.role != UserRole.admin:
            raise forbidden

    return attendance_service.get_attendance_summary(db, on_date, class_id)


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
