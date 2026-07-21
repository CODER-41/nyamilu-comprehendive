"""
Classes module router. See PRD.md FR-6, design.md section 4.2 (grouped with
learners), schema.md 2.3/2.4.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_role
from app.models.user import User, UserRole
from app.schemas.class_ import ClassCreate, ClassOut, TeacherClassAssign
from app.services import classes_service

router = APIRouter(prefix="/api/v1/classes", tags=["classes"])


@router.post(
    "/",
    response_model=ClassOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def create_class(payload: ClassCreate, db: Session = Depends(get_db)):
    return classes_service.create_class(db, payload)


@router.get("/", response_model=list[ClassOut])
def list_classes(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Any authenticated role may list active classes (teachers/parents need
    # this for context — e.g. picking a class when creating a learner) —
    # `user` is required (must be logged in) but not role-restricted further.
    return classes_service.list_classes(db)


@router.post(
    "/assign-teacher",
    dependencies=[Depends(require_role(UserRole.admin))],
)
def assign_teacher(payload: TeacherClassAssign, db: Session = Depends(get_db)):
    classes_service.assign_teacher(db, payload)
    return {"status": "assigned"}