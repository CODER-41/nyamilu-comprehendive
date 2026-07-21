"""
messages + message_recipients tables. See schema.md 2.15 / 2.16.
"""
import enum
import uuid

from sqlalchemy import String, Text, Enum, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import UUIDPKMixin, TimestampMixin


class MessageType(str, enum.Enum):
    broadcast = "broadcast"
    individual = "individual"


class Channel(str, enum.Enum):
    in_app = "in_app"
    email = "email"
    sms = "sms"  # reserved for phase 2


class DeliveryStatus(str, enum.Enum):
    pending = "pending"
    sent = "sent"
    failed = "failed"


class Message(UUIDPKMixin, TimestampMixin, Base):
    __tablename__ = "messages"

    type: Mapped[MessageType] = mapped_column(Enum(MessageType), nullable=False)
    learner_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("learners.id"), nullable=True
    )
    subject: Mapped[str] = mapped_column(String, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    sent_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))


class MessageRecipient(UUIDPKMixin, Base):
    __tablename__ = "message_recipients"

    message_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("messages.id"))
    recipient_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    read_at: Mapped[DateTime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    channel: Mapped[Channel] = mapped_column(Enum(Channel), default=Channel.in_app)
    delivery_status: Mapped[DeliveryStatus] = mapped_column(
        Enum(DeliveryStatus), default=DeliveryStatus.pending
    )
