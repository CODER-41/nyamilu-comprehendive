"""
Notification tasks — channel-agnostic per design.md section 4.6.
Called via notify(recipient, template, data); today only email is wired up,
sms is a stub for phase 2.
"""
from app.worker import celery_app


@celery_app.task(name="notify_absence")
def notify_absence(learner_id: str, date: str):
    """Triggered when attendance is marked 'absent'. See rules.md R-18."""
    # TODO: resolve guardian(s) for learner_id, send via app.lib.channels.email
    pass


@celery_app.task(name="send_broadcast")
def send_broadcast(message_id: str):
    """
    Fan-out a broadcast message to every parent with at least one active
    learner (rules.md R-23). Runs in the worker, not inline in the API
    request, so this scales to hundreds of parents without slowing down
    the send endpoint (design.md section 4.6).

    Actual email delivery is still a TODO (architecture.md's notification
    channel abstraction) — this creates the message_recipient rows and
    marks them delivered via the in-app channel, which is enough for the
    inbox endpoint to show the message today.
    """
    import uuid as uuid_module
    from app.core.database import SessionLocal
    from app.models.communication import Message, MessageRecipient, Channel, DeliveryStatus
    from app.models.learner import Learner, LearnerGuardian, LearnerStatus

    db = SessionLocal()
    try:
        message = db.get(Message, uuid_module.UUID(message_id))
        if not message:
            return

        parent_ids = (
            db.query(LearnerGuardian.guardian_id)
            .join(Learner, LearnerGuardian.learner_id == Learner.id)
            .filter(Learner.status == LearnerStatus.active)
            .distinct()
            .all()
        )
        for (parent_id,) in parent_ids:
            db.add(
                MessageRecipient(
                    message_id=message.id,
                    recipient_id=parent_id,
                    channel=Channel.in_app,
                    delivery_status=DeliveryStatus.sent,
                )
            )
        db.commit()
    finally:
        db.close()