"""
Celery app entrypoint for the worker/beat containers. See architecture.md
section 2 and 4.1 (Dockerfile worker/beat targets).
"""
from celery import Celery

from app.core.config import settings

# Import every model explicitly before anything touches the database in
# this process — see app/models/__init__.py for why this matters. Without
# this, tasks that only import a subset of models can hit
# NoReferencedTableError on foreign keys to a table whose model was never
# imported in THIS process (a real bug this fixed — see send_broadcast).
import app.models  # noqa: F401

celery_app = Celery(
    "nyamilu",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=["app.tasks.notifications"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Africa/Nairobi",
    enable_utc=True,
)

# TODO: celery_app.conf.beat_schedule — reminder jobs (before-term, mid-term,
# outstanding balance) per rules.md R-15, and nightly backup job per
# architecture.md section 5.