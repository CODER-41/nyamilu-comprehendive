"""
Business logic for messages/message_recipients. See design.md section 4.6
and rules.md R-23..R-25.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.communication import Message, MessageRecipient, MessageType, Channel, DeliveryStatus
from app.models.learner import LearnerGuardian
from app.schemas.communication import BroadcastCreate, IndividualMessageCreate
from app.tasks.notifications import send_broadcast


def create_broadcast(db: Session, data: BroadcastCreate, sent_by: uuid.UUID) -> Message:
    """
    Creates the message row synchronously, then hands the fan-out (could be
    hundreds of recipients) to the worker — rules.md R-23, design.md 4.6.
    """
    message = Message(
        type=MessageType.broadcast,
        learner_id=None,
        subject=data.subject,
        body=data.body,
        sent_by=sent_by,
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    send_broadcast.delay(message_id=str(message.id))
    return message


def create_individual_message(
    db: Session, data: IndividualMessageCreate, sent_by: uuid.UUID
) -> Message:
    """
    Individual messages always resolve to a specific learner's guardian(s)
    (rules.md R-24). The recipient count here is small (1-2 guardians), so
    this resolves and inserts synchronously rather than going through the
    worker — unlike the broadcast path, there's no "hundreds of parents"
    scale concern.
    """
    message = Message(
        type=MessageType.individual,
        learner_id=data.learner_id,
        subject=data.subject,
        body=data.body,
        sent_by=sent_by,
    )
    db.add(message)
    db.flush()  # assigns message.id

    guardian_ids = [
        row.guardian_id
        for row in db.query(LearnerGuardian).filter_by(learner_id=data.learner_id).all()
    ]
    for guardian_id in guardian_ids:
        db.add(
            MessageRecipient(
                message_id=message.id,
                recipient_id=guardian_id,
                channel=Channel.in_app,
                delivery_status=DeliveryStatus.sent,
            )
        )

    db.commit()
    db.refresh(message)
    return message


def get_inbox(db: Session, recipient_id: uuid.UUID) -> list[dict]:
    """
    Joins message_recipients -> messages so each row carries both the
    message content and THIS recipient's own read/delivery state (R-25 —
    read state is per-recipient, never global).
    """
    rows = (
        db.query(MessageRecipient, Message)
        .join(Message, MessageRecipient.message_id == Message.id)
        .filter(MessageRecipient.recipient_id == recipient_id)
        .order_by(Message.created_at.desc())
        .all()
    )
    return [
        {
            "message_id": message.id,
            "type": message.type,
            "subject": message.subject,
            "body": message.body,
            "sent_by": message.sent_by,
            "created_at": message.created_at,
            "read_at": recipient_row.read_at,
            "channel": recipient_row.channel,
            "delivery_status": recipient_row.delivery_status,
        }
        for recipient_row, message in rows
    ]


def mark_read(db: Session, message_id: uuid.UUID, recipient_id: uuid.UUID) -> MessageRecipient | None:
    row = (
        db.query(MessageRecipient)
        .filter_by(message_id=message_id, recipient_id=recipient_id)
        .first()
    )
    if not row:
        return None
    if row.read_at is None:
        row.read_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(row)
    return row