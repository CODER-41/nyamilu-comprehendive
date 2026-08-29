from datetime import date
from types import SimpleNamespace
from unittest.mock import Mock, patch
import uuid

import pytest
from pydantic import ValidationError

from app.deps.auth import get_current_user
from app.models.attendance import AttendanceStatus
from app.models.discipline import Severity
from app.models.user import User, UserRole, UserStatus
from app.schemas.attendance import AttendanceMarkItem, AttendanceMarkRequest
from app.schemas.discipline import DisciplineRecordCreate
from app.schemas.user import UserCreate
from app.services.attendance_service import mark_attendance
from app.services.auth_service import authenticate_user
from app.services.discipline_service import create_record


def test_suspended_user_cannot_log_in():
    user = User(
        id=uuid.uuid4(),
        role=UserRole.teacher,
        full_name="Suspended Teacher",
        email="suspended@example.test",
        password_hash="not-used",
        status=UserStatus.suspended,
    )
    db = Mock()
    db.query.return_value.filter.return_value.first.return_value = user

    with patch("app.services.auth_service.verify_password") as verify_password:
        assert authenticate_user(db, user.email, "password") is None
        verify_password.assert_not_called()


def test_suspended_user_cannot_use_an_existing_access_token():
    user_id = uuid.uuid4()
    db = Mock()
    db.get.return_value = SimpleNamespace(id=user_id, status=UserStatus.suspended)

    with patch("app.deps.auth.decode_token", return_value={"type": "access", "sub": str(user_id)}):
        with pytest.raises(Exception) as exc_info:
            get_current_user(token="valid-but-suspended", db=db)

    assert exc_info.value.status_code == 401


def test_attendance_rejects_learners_outside_the_selected_class():
    requested_class_id = uuid.uuid4()
    payload = AttendanceMarkRequest(
        date=date.today(),
        entries=[AttendanceMarkItem(learner_id=uuid.uuid4(), status=AttendanceStatus.present)],
    )
    db = Mock()
    db.query.return_value.filter.return_value.all.return_value = []

    with pytest.raises(ValueError, match="active learner in this class"):
        mark_attendance(db, requested_class_id, payload, recorded_by=uuid.uuid4())

    db.commit.assert_not_called()


def test_moderate_discipline_record_is_shared_with_a_parent_by_default():
    db = Mock()
    payload = DisciplineRecordCreate(
        learner_id=uuid.uuid4(),
        category="Behaviour",
        description="Repeated disruption during class.",
        severity=Severity.moderate,
    )

    record = create_record(db, payload, recorded_by=uuid.uuid4())

    assert record.share_with_parent is True
    db.add.assert_called_once_with(record)
    db.commit.assert_called_once()
    db.refresh.assert_called_once_with(record)


def test_user_creation_requires_a_login_identifier_and_secure_password():
    with pytest.raises(ValidationError):
        UserCreate(
            full_name="No Contact Parent",
            role=UserRole.parent,
            password="password123",
        )

    with pytest.raises(ValidationError):
        UserCreate(
            full_name="Short Password Parent",
            role=UserRole.parent,
            email="parent@example.test",
            password="short",
        )
