"""Read and maintain class timetables."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.models.class_ import TeacherClass
from app.models.learner import Learner, LearnerGuardian
from app.models.timetable import TimetableEntry
from app.models.user import User, UserRole
from app.schemas.timetable import TimetableEntryCreate, TimetableEntryOut

router = APIRouter(prefix="/api/v1/timetable", tags=["timetable"])


@router.get("/classes/{class_id}", response_model=list[TimetableEntryOut])
def list_timetable(
    class_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role == UserRole.teacher:
        assigned = db.query(TeacherClass).filter_by(teacher_id=user.id, class_id=class_id).first()
        if not assigned:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this class."}})
    elif user.role == UserRole.parent:
        linked = (
            db.query(LearnerGuardian)
            .join(Learner, Learner.id == LearnerGuardian.learner_id)
            .filter(LearnerGuardian.guardian_id == user.id, Learner.class_id == class_id)
            .first()
        )
        if not linked:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this class."}})
    elif user.role != UserRole.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this class."}})
    return (
        db.query(TimetableEntry)
        .filter_by(class_id=class_id)
        .order_by(TimetableEntry.day_of_week, TimetableEntry.start_time)
        .all()
    )


@router.post("/", response_model=TimetableEntryOut)
def create_timetable_entry(
    payload: TimetableEntryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "Only administrators can edit timetables."}},
        )
    if payload.end_time <= payload.start_time:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"error": {"code": "INVALID_TIMETABLE_ENTRY", "message": "end_time must be after start_time."}},
        )
    entry = TimetableEntry(**payload.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
