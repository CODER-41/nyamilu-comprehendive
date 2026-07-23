"""
Resource-aware RBAC dependencies. See design.md section 3 and rules.md
section 1 for the actual rule set these implement.
"""
import uuid

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps.auth import get_current_user
from app.models.user import User, UserRole
from app.models.learner import Learner
from app.models.class_ import TeacherClass
from app.models.learner import LearnerGuardian


def require_role(*allowed_roles: UserRole):
    """Simple role gate — use for endpoints with no per-resource ownership check."""

    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": {
                        "code": "FORBIDDEN_RESOURCE",
                        "message": "You do not have access to this resource.",
                    }
                },
            )
        return user

    return checker


def require_class_access(
    class_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> User:
    """
    Gate for actions scoped to a whole class rather than a single learner —
    e.g. marking attendance for a class (rules.md R-17: only the class's
    assigned teacher(s) or Admin may mark attendance for that class).
    Returns the user (not the class) since callers already have class_id
    from the path and just need to know they're allowed to act on it.
    """
    if user.role == UserRole.admin:
        return user

    if user.role == UserRole.teacher:
        owns_class = (
            db.query(TeacherClass)
            .filter_by(teacher_id=user.id, class_id=class_id)
            .first()
        )
        if owns_class:
            return user

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "error": {
                "code": "FORBIDDEN_RESOURCE",
                "message": "You do not have access to this class.",
            }
        },
    )


def user_can_access_learner(db: Session, user: User, learner: Learner) -> bool:
    """
    Same ownership rule as get_accessible_learner (R-1, R-2, R-5), but as a
    plain boolean check instead of a path-param dependency — for routes
    where the learner_id comes from a request body rather than the URL
    (e.g. submitting an assessment), so it can't be wired up as a FastAPI
    path dependency the same way.
    """
    if user.role == UserRole.admin:
        return True
    if user.role == UserRole.teacher:
        return bool(
            db.query(TeacherClass)
            .filter_by(teacher_id=user.id, class_id=learner.class_id)
            .first()
        )
    if user.role == UserRole.parent:
        return bool(
            db.query(LearnerGuardian)
            .filter_by(guardian_id=user.id, learner_id=learner.id)
            .first()
        )
    return False


def require_fees_access_to_learner(
    learner_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Learner:
    """
    Fees-specific ownership check — deliberately different from
    get_accessible_learner. Bursar needs access to EVERY learner's fee data
    (rules.md R-3: bursar reads bio data school-wide, and fees are the
    bursar's whole job), not just learners tied to a class they teach.
    Teacher gets NO access here regardless of class assignment (rules.md
    R-4: teacher must never read fee_structures or payments).
    """
    learner = db.get(Learner, learner_id)

    if user.role in (UserRole.admin, UserRole.bursar):
        if not learner:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"error": {"code": "NOT_FOUND", "message": "Learner not found."}},
            )
        return learner

    forbidden = HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "error": {
                "code": "FORBIDDEN_RESOURCE",
                "message": "You do not have access to this learner's fee records.",
            }
        },
    )

    if not learner:
        raise forbidden

    if user.role == UserRole.parent:
        is_guardian = (
            db.query(LearnerGuardian)
            .filter_by(guardian_id=user.id, learner_id=learner.id)
            .first()
        )
        if is_guardian:
            return learner
        raise forbidden

    # Teacher (and anyone else): never, regardless of class ownership (R-4).
    raise forbidden


def get_accessible_learner(
    learner_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Learner:
    """
    Resolves a learner by id AND enforces ownership scoping in one step:
      - Admin: full access (rules.md R-5), but still gets a real 404 if the
        learner genuinely doesn't exist.
      - Teacher: only learners in a class they're assigned to (R-2).
      - Parent: only learners linked to them as guardian (R-1).
      - Anyone else / no match: a generic forbidden response — never confirms
        or denies that the learner exists to an unauthorized requester (R-6).

    Use this as a route dependency instead of a raw learner_id path param
    whenever a single learner's data is being read or written — it returns
    the already-authorized Learner object so the route doesn't need to
    re-fetch or re-check anything.
    """
    learner = db.get(Learner, learner_id)

    if user.role == UserRole.admin:
        if not learner:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"error": {"code": "NOT_FOUND", "message": "Learner not found."}},
            )
        return learner

    forbidden = HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "error": {
                "code": "FORBIDDEN_RESOURCE",
                "message": "You do not have access to this learner's records.",
            }
        },
    )

    if not learner:
        # Don't distinguish "doesn't exist" from "not yours" for non-admins (R-6).
        raise forbidden

    if user.role == UserRole.teacher:
        owns_class = (
            db.query(TeacherClass)
            .filter_by(teacher_id=user.id, class_id=learner.class_id)
            .first()
        )
        if owns_class:
            return learner
        raise forbidden

    if user.role == UserRole.parent:
        is_guardian = (
            db.query(LearnerGuardian)
            .filter_by(guardian_id=user.id, learner_id=learner.id)
            .first()
        )
        if is_guardian:
            return learner
        raise forbidden

    # Bursar and any other role: no ownership concept for a single learner
    # record at this endpoint — see rules.md R-3/R-4 for what bursar CAN see
    # (bio data, via the list endpoint) vs what they can never see (grades,
    # discipline) in other modules.
    raise forbidden