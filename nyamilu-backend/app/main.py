"""
FastAPI app entrypoint. See architecture.md section 3 for the full layout
this assembles, and design.md section 2 for the request lifecycle.
"""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings

# See app/models/__init__.py — guarantees every model is registered with
# Base.metadata in this process, same reasoning as app/worker.py. The API
# process happened to get this for free via transitive router imports, but
# making it explicit here means that's no longer an accident.
import app.models  # noqa: F401

from app.routers import (
    auth,
    users,
    classes,
    learners,
    attendance,
    academics,
    fees,
    communication,
    discipline,
    timetable,
)

app = FastAPI(
    title="Nyamilu Junior School Management System API",
    version="0.1.0",
)

# --- CORS: lets the frontend (a different origin/port during dev) call this
# API from a browser at all. See CORS_ALLOWED_ORIGINS in .env. ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers (all mounted under /api/v1/... per design.md section 8) ---
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(classes.router)
app.include_router(learners.router)
app.include_router(attendance.router)
app.include_router(academics.router)
app.include_router(fees.router)
app.include_router(communication.router)
app.include_router(discipline.router)
app.include_router(timetable.router)


# --- Centralized error shape: { "error": { "code", "message" } } ---
# See design.md section 7. Two handlers cover every error path:
#   1. Pydantic validation failures (422s from bad request bodies/params)
#   2. ANY HTTPException, including FastAPI's own built-ins (e.g. the 401
#      "Not authenticated" raised by OAuth2PasswordBearer before our own
#      code even runs) — without this, that one path returns a differently
#      shaped error than everything else, which is exactly the kind of
#      inconsistency that trips up a frontend written against "the" error
#      shape.
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": exc.errors()}},
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    detail = exc.detail
    # Our own raises already pass detail={"error": {...}} — pass those through
    # unchanged. Anything else (FastAPI/Starlette's own built-in exceptions)
    # gets wrapped into the same shape so every error response looks the same
    # to a client, regardless of where in the stack it came from.
    if isinstance(detail, dict) and "error" in detail:
        content = detail
    else:
        content = {"error": {"code": "HTTP_ERROR", "message": str(detail)}}
    return JSONResponse(status_code=exc.status_code, content=content)


@app.get("/healthz", tags=["health"])
def healthz():
    return {"status": "ok"}