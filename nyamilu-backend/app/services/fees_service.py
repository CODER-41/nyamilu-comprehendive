"""
Business logic for fee_structures/payments/learner_balances/receipts. See
design.md section 4.5 and rules.md R-11..R-15.
"""
import uuid

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.fees import FeeStructure, Payment, LearnerBalance, Receipt
from app.models.learner import Learner, LearnerStatus
from app.schemas.fees import FeeStructureCreate, PaymentCreate


class DuplicateFeeStructureError(Exception):
    pass


class LearnerNotFoundError(Exception):
    pass


def create_fee_structure(
    db: Session, data: FeeStructureCreate, created_by: uuid.UUID
) -> FeeStructure:
    existing = db.query(FeeStructure).filter_by(class_id=data.class_id, term=data.term).first()
    if existing:
        raise DuplicateFeeStructureError(
            f"A fee structure already exists for this class and term '{data.term}'."
        )
    obj = FeeStructure(
        class_id=data.class_id, term=data.term, amount=data.amount, created_by=created_by
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def list_fee_structures(
    db: Session, class_id: uuid.UUID | None, term: str | None
) -> list[FeeStructure]:
    query = db.query(FeeStructure)
    if class_id:
        query = query.filter(FeeStructure.class_id == class_id)
    if term:
        query = query.filter(FeeStructure.term == term)
    return query.all()


def _compute_balance(db: Session, learner: Learner, term: str) -> float:
    fee_total = (
        db.query(func.coalesce(func.sum(FeeStructure.amount), 0))
        .filter_by(class_id=learner.class_id, term=term)
        .scalar()
    )
    paid_total = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter_by(learner_id=learner.id, term=term)
        .scalar()
    )
    return float(fee_total) - float(paid_total)


def record_payment(
    db: Session, data: PaymentCreate, recorded_by: uuid.UUID
) -> tuple[Payment, Receipt]:
    learner = db.get(Learner, data.learner_id)
    if not learner:
        raise LearnerNotFoundError(f"Learner '{data.learner_id}' not found.")

    payment = Payment(
        learner_id=data.learner_id,
        term=data.term,
        amount=data.amount,
        method=data.method,
        reference_number=data.reference_number,
        recorded_by=recorded_by,
    )
    db.add(payment)
    db.flush()

    new_balance = _compute_balance(db, learner, data.term)

    balance_row = db.get(LearnerBalance, {"learner_id": learner.id, "term": data.term})
    if balance_row:
        balance_row.balance = new_balance
    else:
        balance_row = LearnerBalance(learner_id=learner.id, term=data.term, balance=new_balance)
        db.add(balance_row)

    receipt = Receipt(
        payment_id=payment.id,
        receipt_number=f"RCT-{payment.id.hex[:10].upper()}",
    )
    db.add(receipt)

    db.commit()
    db.refresh(payment)
    db.refresh(receipt)
    return payment, receipt


def get_balance(db: Session, learner: Learner, term: str) -> float:
    balance_row = db.get(LearnerBalance, {"learner_id": learner.id, "term": term})
    if balance_row:
        return float(balance_row.balance)
    return _compute_balance(db, learner, term)


def list_receipts_for_learner(db: Session, learner_id: uuid.UUID) -> list[Receipt]:
    return (
        db.query(Receipt)
        .join(Payment, Receipt.payment_id == Payment.id)
        .filter(Payment.learner_id == learner_id)
        .all()
    )


def get_summary(db: Session, term: str) -> dict:
    """
    School-wide fees snapshot for a term — admin/bursar dashboard use
    (see design.md dashboard section). Iterates active learners rather
    than a single aggregate query since balance can fall back to a
    computed value when no LearnerBalance row exists yet (see get_balance).
    """
    total_collected = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter_by(term=term)
        .scalar()
    )
    learners = db.query(Learner).filter(Learner.status == LearnerStatus.active).all()
    total_outstanding = 0.0
    learners_with_balance = 0
    for learner in learners:
        balance = get_balance(db, learner, term)
        if balance > 0:
            total_outstanding += balance
            learners_with_balance += 1
    return {
        "term": term,
        "total_collected": float(total_collected),
        "total_outstanding": total_outstanding,
        "learners_with_balance": learners_with_balance,
    }
