"""
Importing this package guarantees every model is registered with
Base.metadata — needed because SQLAlchemy only resolves a ForeignKey to a
table once that table's model class has actually been imported somewhere
in the current process.

The API process happens to import every model transitively (via its
routers/services), but the Celery worker process only imports whatever
each task file imports directly — which is NOT guaranteed to cover every
model. This caused a real bug: send_broadcast (in app/tasks/notifications.py)
imports Message/MessageRecipient/Learner but never User, so
message_recipients.recipient_id's FK to users.id failed to resolve inside
the worker process specifically, while working fine in the API process.

Fix: both app/main.py and app/worker.py import this package explicitly at
startup, so neither process can ever be missing a model.
"""
from app.models import user  # noqa: F401
from app.models import class_  # noqa: F401
from app.models import learner  # noqa: F401
from app.models import attendance  # noqa: F401
from app.models import academics  # noqa: F401
from app.models import fees  # noqa: F401
from app.models import communication  # noqa: F401
from app.models import discipline  # noqa: F401
from app.models import timetable  # noqa: F401
from app.models import audit  # noqa: F401