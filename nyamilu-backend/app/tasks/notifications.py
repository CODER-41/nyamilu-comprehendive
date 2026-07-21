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
    """Fan-out a broadcast message to all active parents. See design.md 4.6."""
    # TODO: resolve all active parent recipients, send + record message_recipients
    pass
