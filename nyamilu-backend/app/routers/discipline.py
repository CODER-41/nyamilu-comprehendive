"""Discipline records, scoped to the caller's permitted learners."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import user_can_access_learner
from app.models.learner import Learner
from app.models.user import User, UserRole
from app.schemas.discipline import DisciplineRecordCreate, DisciplineRecordOut
from app.services import discipline_service

router = APIRouter(prefix="/api/v1/discipline", tags=["discipline"])


@router.get("/", response_model=list[DisciplineRecordOut])
def list_discipline(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    if user.role == UserRole.bursar:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to discipline records."}},
        )
    return discipline_service.list_records(db, user)


@router.post("/", response_model=DisciplineRecordOut)
def create_discipline(
    payload: DisciplineRecordCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in (UserRole.admin, UserRole.teacher):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You cannot create discipline records."}},
        )
    learner = db.get(Learner, payload.learner_id)
    if not learner or not user_can_access_learner(db, user, learner):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this learner."}},
        )
    return discipline_service.create_record(db, payload, recorded_by=user.id)
