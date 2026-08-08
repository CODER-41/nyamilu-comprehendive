import uuid
from pydantic import BaseModel, ConfigDict, Field, model_validator
from app.models.fees import PaymentMethod


class FeeStructureCreate(BaseModel):
    class_id: uuid.UUID
    term: str
    amount: float = Field(gt=0)


class FeeStructureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    class_id: uuid.UUID
    term: str
    amount: float
    created_by: uuid.UUID


class PaymentCreate(BaseModel):
    learner_id: uuid.UUID
    term: str
    amount: float = Field(gt=0)
    method: PaymentMethod
    reference_number: str | None = None

    @model_validator(mode="after")
    def check_reference_required(self):
        """rules.md R-12: mpesa/bank payments must carry a reference number; cash doesn't."""
        if self.method in (PaymentMethod.mpesa, PaymentMethod.bank) and not self.reference_number:
            raise ValueError("reference_number is required for mpesa and bank payments")
        return self


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    learner_id: uuid.UUID
    term: str
    amount: float
    method: PaymentMethod
    reference_number: str | None
    recorded_by: uuid.UUID


class ReceiptOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    payment_id: uuid.UUID
    receipt_number: str
    pdf_url: str | None


class PaymentWithReceiptOut(BaseModel):
    payment: PaymentOut
    receipt: ReceiptOut


class BalanceOut(BaseModel):
    learner_id: uuid.UUID
    term: str
    balance: float


class FeesSummaryOut(BaseModel):
    term: str
    total_collected: float
    total_outstanding: float
    learners_with_balance: int
