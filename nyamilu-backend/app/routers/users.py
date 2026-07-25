"""
Users module router. See PRD.md FR-3 (Admin creates Teacher/Bursar/Parent
accounts), design.md section 4.1.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.rbac import require_role
from app.models.user import UserRole
from app.schemas.user import UserCreate, UserOut
from app.services import users_service
from app.services.users_service import DuplicateUserError

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.post(
    "/",
    response_model=UserOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    try:
        return users_service.create_user(db, payload)
    except DuplicateUserError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"error": {"code": "DUPLICATE_USER", "message": str(e)}},
        )


@router.get(
    "/",
    response_model=list[UserOut],
    dependencies=[Depends(require_role(UserRole.admin))],
)
def list_users(role: UserRole | None = Query(None), db: Session = Depends(get_db)):
    return users_service.list_users(db, role)