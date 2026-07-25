"""
Communication module router. See PRD.md FR-22..FR-25, design.md section
4.6, rules.md R-23..R-25.
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_role, user_can_access_learner
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.schemas.communication import (
    BroadcastCreate,
    IndividualMessageCreate,
    MessageOut,
    InboxItemOut,
)
from app.services import communication_service

router = APIRouter(prefix="/api/v1/communication", tags=["communication"])


@router.post(
    "/broadcast",
    response_model=MessageOut,
    dependencies=[Depends(require_role(UserRole.admin))],
)
def send_broadcast_message(
    payload: BroadcastCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return communication_service.create_broadcast(db, payload, sent_by=user.id)


@router.post("/individual", response_model=MessageOut)
def send_individual_message(
    payload: IndividualMessageCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """
    Admin can message any learner's guardian(s); a Teacher only for
    learners in their own assigned class (same ownership rule as
    submitting an assessment — see app.deps.rbac.user_can_access_learner).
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
        if not learner or not user_can_access_learner(db, user, learner):
            raise forbidden

    return communication_service.create_individual_message(db, payload, sent_by=user.id)


@router.get("/inbox", response_model=list[InboxItemOut])
def get_inbox(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Every role can have an inbox (parents get absence/discipline/fee
    # notices, teachers and bursar could receive admin broadcasts too) —
    # scoped to the current user's own recipient rows only (rules.md R-25).
    return communication_service.get_inbox(db, user.id)


@router.post("/{message_id}/read")
def mark_message_read(
    message_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = communication_service.mark_read(db, message_id, user.id)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "NOT_FOUND", "message": "Message not found in your inbox."}},
        )
    return {"status": "read", "read_at": row.read_at}