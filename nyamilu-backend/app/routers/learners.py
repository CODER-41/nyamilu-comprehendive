"""
Learners module router. See PRD.md FR-5, design.md section 4.2, rules.md
section 1 (R-1..R-6) for the access rules enforced via app.deps.rbac.
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_role, get_accessible_learner
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.schemas.learner import LearnerCreate, LearnerOut, GuardianLinkCreate
from app.services import learners_service
from app.services.learners_service import (
    DuplicateAdmissionNumberError,
    InvalidLearnerRelationError,
)

router = APIRouter(prefix="/api/v1/learners", tags=["learners"])


@router.post(
    "/",
    response_model=LearnerOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def create_learner(payload: LearnerCreate, db: Session = Depends(get_db)):
    try:
        return learners_service.create_learner(db, payload)
    except DuplicateAdmissionNumberError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"error": {"code": "DUPLICATE_ADMISSION_NUMBER", "message": str(e)}},
        )
    except InvalidLearnerRelationError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"error": {"code": "INVALID_LEARNER_RELATION", "message": str(e)}},
        )


@router.get("/", response_model=list[LearnerOut])
def list_learners(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """
    Scope varies by role (rules.md R-1..R-4):
      admin/bursar -> every active learner's bio data
      teacher      -> only learners in their assigned classes
      parent       -> only their own linked learner(s)
    """
    if user.role in (UserRole.admin, UserRole.bursar):
        return learners_service.list_all_active(db)
    if user.role == UserRole.teacher:
        return learners_service.list_for_teacher(db, user.id)
    if user.role == UserRole.parent:
        return learners_service.list_for_parent(db, user.id)
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this resource."}},
    )


@router.get("/{learner_id}", response_model=LearnerOut)
def get_learner(learner: Learner = Depends(get_accessible_learner)):
    # get_accessible_learner already did the ownership check (R-1, R-2) and
    # the not-found handling (R-6) — nothing left to do here.
    return learner


@router.delete(
    "/{learner_id}",
    response_model=LearnerOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def withdraw_learner(learner_id: uuid.UUID, db: Session = Depends(get_db)):
    learner = db.get(Learner, learner_id)
    if not learner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "NOT_FOUND", "message": "Learner not found."}},
        )
    return learners_service.withdraw_learner(db, learner)


@router.post(
    "/{learner_id}/guardians",
    dependencies=[Depends(require_role(UserRole.admin))],
)
def link_guardian(learner_id: uuid.UUID, payload: GuardianLinkCreate, db: Session = Depends(get_db)):
    try:
        learners_service.link_guardian(db, learner_id, payload.guardian_id, payload.relationship)
    except InvalidLearnerRelationError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"error": {"code": "INVALID_LEARNER_RELATION", "message": str(e)}},
        )
    return {"status": "linked"}
