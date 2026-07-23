"""
Academics (CBC) module router. See PRD.md FR-11..FR-14, design.md section
4.4, rules.md R-7..R-10.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_role, get_accessible_learner, user_can_access_learner
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.models.class_ import GradeLevel
from app.schemas.academics import (
    SubjectCreate,
    SubjectOut,
    AssessmentCreate,
    AssessmentOut,
    ReportCardOut,
)
from app.services import academics_service

router = APIRouter(prefix="/api/v1/academics", tags=["academics"])


@router.post(
    "/subjects",
    response_model=SubjectOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def create_subject(payload: SubjectCreate, db: Session = Depends(get_db)):
    return academics_service.create_subject(db, payload)


@router.get("/subjects", response_model=list[SubjectOut])
def list_subjects(
    grade_level: GradeLevel | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return academics_service.list_subjects(db, grade_level)


@router.post("/assessments", response_model=AssessmentOut)
def submit_assessment(
    payload: AssessmentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Only Admin or the learner's own assigned teacher may submit an
    assessment (PRD.md FR-12). Score validation (0-100) happens at the
    schema layer; CBC level is always computed server-side in the service,
    never accepted from the request (rules.md R-8).
    """
    if user.role not in (UserRole.admin, UserRole.teacher):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this resource."}},
        )

    learner = db.get(Learner, payload.learner_id)
    forbidden = HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={"error": {"code": "FORBIDDEN_RESOURCE", "message": "You do not have access to this learner's records."}},
    )

    if user.role == UserRole.admin:
        if not learner:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"error": {"code": "NOT_FOUND", "message": "Learner not found."}},
            )
    else:
        # Teacher: don't confirm/deny existence to an unauthorized requester (R-6).
        if not learner or not user_can_access_learner(db, user, learner):
            raise forbidden

    return academics_service.submit_assessment(db, payload, recorded_by=user.id)


@router.get("/report-card/{learner_id}", response_model=ReportCardOut)
def get_report_card(
    term: str = Query(...),
    learner: Learner = Depends(get_accessible_learner),
    db: Session = Depends(get_db),
):
    # get_accessible_learner already enforced R-1/R-2/R-6 — same ownership
    # rule applies to viewing a report card as to viewing the learner itself.
    return academics_service.get_report_card(db, learner, term)