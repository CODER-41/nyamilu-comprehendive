# Nyamilu Junior School Management System — Backend

FastAPI + PostgreSQL + Redis/Celery, containerized with Docker. See the
project docs (PRD.md, architecture.md, design.md, rules.md, schema.md) for
full context — this README just covers getting it running.

## Quick start (local dev)

1. Copy `.env.example` to `.env` and fill in real values (at minimum,
   change `SECRET_KEY` and `DB_PASSWORD`).
2. `docker compose up --build`
3. API is at http://localhost:8000 — try http://localhost:8000/healthz
4. Interactive API docs: http://localhost:8000/docs

## Running migrations

```
docker compose exec api alembic revision --autogenerate -m "initial tables"
docker compose exec api alembic upgrade head
```

## Running tests

```
docker compose exec api pytest
```

## What's implemented vs. stubbed

- **Fully implemented**: project skeleton, Docker setup, all SQLAlchemy
  models (matching schema.md), JWT auth (`/api/v1/auth/login`), password
  hashing, `/healthz`, Alembic migration environment, a working smoke test.
- **Stubbed (TODO markers in each file)**: every other router
  (users/learners/attendance/academics/fees/communication/discipline/
  timetable), the ownership-scoped RBAC check (`require_ownership` in
  `app/deps/rbac.py`), Celery beat schedule for reminders, notification
  sending, PDF generation, and the Excel import's actual insert logic.

Build order suggestion: follow PRD.md's milestones. `learners` + `classes`
next (student/class foundation), since almost everything else depends on
learners existing.
# nyamilu-comprehendive
