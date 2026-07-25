import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.models.communication import MessageType, Channel, DeliveryStatus


class BroadcastCreate(BaseModel):
    subject: str
    body: str


class IndividualMessageCreate(BaseModel):
    learner_id: uuid.UUID  # R-24: an individual message always resolves to a learner
    subject: str
    body: str


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    type: MessageType
    learner_id: uuid.UUID | None
    subject: str
    body: str
    sent_by: uuid.UUID
    created_at: datetime


class InboxItemOut(BaseModel):
    """
    One row per (message, recipient) — this is what a recipient's inbox
    shows: the message content plus THEIR OWN read/delivery state, not a
    global view of the message (rules.md R-25: read state is per-recipient).
    """
    message_id: uuid.UUID
    type: MessageType
    subject: str
    body: str
    sent_by: uuid.UUID
    created_at: datetime
    read_at: datetime | None
    channel: Channel
    delivery_status: DeliveryStatus