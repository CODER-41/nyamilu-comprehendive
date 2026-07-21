"""
communication module router. See design.md section 4 for this module's design,
rules.md for the access rules this router must enforce, and schema.md for
the underlying tables.

TODO: implement endpoints per PRD.md functional requirements for this module.
Pattern to follow (see app/routers/auth.py + app/services/auth_service.py):
  router function -> Pydantic request/response schemas -> service function
  -> SQLAlchemy session. Keep business logic in app/services/communication_service.py,
  not in this file.
"""
from fastapi import APIRouter, Depends

from app.deps.rbac import require_role
from app.models.user import UserRole

router = APIRouter(prefix="/api/v1/communication", tags=["communication"])

# Example of the RBAC pattern to use once real endpoints are added:
# @router.get("/", dependencies=[Depends(require_role(UserRole.admin))])
# def list_communication():
#     ...
