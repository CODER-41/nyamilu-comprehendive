"""
FastAPI app entrypoint. See architecture.md section 3 for the full layout
this assembles, and design.md section 2 for the request lifecycle.
"""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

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
# See design.md section 7.
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": exc.errors()}},
    )


@app.get("/healthz", tags=["health"])
def healthz():
    return {"status": "ok"}