"""
Fees module router. See PRD.md FR-15..FR-20, design.md section 4.5,
rules.md R-11..R-15.
"""
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.deps.rbac import require_role, require_fees_access_to_learner
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.schemas.fees import (
    FeeStructureCreate,
    FeeStructureOut,
    PaymentCreate,
    PaymentWithReceiptOut,
    BalanceOut,
    ReceiptOut,
    FeesSummaryOut,
)
from app.services import fees_service
from app.services.fees_service import DuplicateFeeStructureError, LearnerNotFoundError

router = APIRouter(prefix="/api/v1/fees", tags=["fees"])


@router.post(
    "/structures",
    response_model=FeeStructureOut,
    dependencies=[Depends(require_role(UserRole.admin, UserRole.bursar))],
)
def create_fee_structure(
    payload: FeeStructureCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    try:
        return fees_service.create_fee_structure(db, payload, created_by=user.id)
    except DuplicateFeeStructureError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"error": {"code": "DUPLICATE_FEE_STRUCTURE", "message": str(e)}},
        )


@router.get(
    "/structures",
    response_model=list[FeeStructureOut],
    dependencies=[Depends(require_role(UserRole.admin, UserRole.bursar))],
)
def list_fee_structures(
    class_id: uuid.UUID | None = Query(None),
    term: str | None = Query(None),
    db: Session = Depends(get_db),
):
    return fees_service.list_fee_structures(db, class_id, term)


@router.get(
    "/summary",
    response_model=FeesSummaryOut,
    dependencies=[Depends(require_role(UserRole.admin, UserRole.bursar))],
)
def get_fees_summary(term: str = Query(...), db: Session = Depends(get_db)):
    return fees_service.get_summary(db, term)


@router.post(
    "/payments",
    response_model=PaymentWithReceiptOut,
    dependencies=[Depends(require_role(UserRole.admin, UserRole.bursar))],
)
def record_payment(
    payload: PaymentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    try:
        payment, receipt = fees_service.record_payment(db, payload, recorded_by=user.id)
    except LearnerNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": {"code": "NOT_FOUND", "message": str(e)}},
        )
    return {"payment": payment, "receipt": receipt}


@router.get("/learners/{learner_id}/balance", response_model=BalanceOut)
def get_balance(
    term: str = Query(...),
    learner: Learner = Depends(require_fees_access_to_learner),
    db: Session = Depends(get_db),
):
    balance = fees_service.get_balance(db, learner, term)
    return BalanceOut(learner_id=learner.id, term=term, balance=balance)


@router.get("/learners/{learner_id}/receipts", response_model=list[ReceiptOut])
def list_receipts(
    learner: Learner = Depends(require_fees_access_to_learner),
    db: Session = Depends(get_db),
):
    return fees_service.list_receipts_for_learner(db, learner.id)
