"""
Business logic for classes/teacher_classes. See design.md section 1
("routers stay thin") and schema.md 2.3/2.4.
"""
import uuid

from sqlalchemy.orm import Session

from app.models.class_ import SchoolClass, ClassStatus, TeacherClass
from app.models.user import User, UserRole
from app.schemas.class_ import ClassCreate, ClassOut, TeacherClassAssign
from app.schemas.user import UserOut


class DuplicateTeacherAssignmentError(Exception):
    pass


class InvalidTeacherAssignmentError(Exception):
    pass


def _class_teacher_map(db: Session, class_ids: list[uuid.UUID]) -> dict[uuid.UUID, User]:
    """
    Maps class_id -> the User who is that class's primary teacher
    (is_class_teacher=True). A class with no primary teacher assigned
    simply won't appear in the returned dict.
    """
    if not class_ids:
        return {}
    links = (
        db.query(TeacherClass)
        .filter(TeacherClass.class_id.in_(class_ids), TeacherClass.is_class_teacher == True)  # noqa: E712
        .all()
    )
    if not links:
        return {}
    teacher_ids = {link.teacher_id for link in links}
    teachers = db.query(User).filter(User.id.in_(teacher_ids)).all()
    teachers_by_id = {t.id: t for t in teachers}
    return {link.class_id: teachers_by_id[link.teacher_id] for link in links if link.teacher_id in teachers_by_id}


def _to_class_out(cls: SchoolClass, teacher: User | None) -> ClassOut:
    return ClassOut(
        id=cls.id,
        grade_level=cls.grade_level,
        stream_label=cls.stream_label,
        status=cls.status,
        class_teacher=UserOut.model_validate(teacher) if teacher else None,
    )


def create_class(db: Session, data: ClassCreate) -> ClassOut:
    obj = SchoolClass(grade_level=data.grade_level, stream_label=data.stream_label)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return _to_class_out(obj, teacher=None)


def list_classes(db: Session) -> list[ClassOut]:
    classes = db.query(SchoolClass).filter(SchoolClass.status == ClassStatus.active).all()
    teacher_map = _class_teacher_map(db, [c.id for c in classes])
    return [_to_class_out(c, teacher_map.get(c.id)) for c in classes]


def assign_teacher(db: Session, data: TeacherClassAssign) -> TeacherClass:
    teacher = db.get(User, data.teacher_id)
    if teacher is None or teacher.role != UserRole.teacher:
        raise InvalidTeacherAssignmentError("teacher_id must identify an existing teacher.")
    if db.get(SchoolClass, data.class_id) is None:
        raise InvalidTeacherAssignmentError("class_id must identify an existing class.")
    existing = (
        db.query(TeacherClass)
        .filter_by(teacher_id=data.teacher_id, class_id=data.class_id)
        .first()
    )
    if existing:
        raise DuplicateTeacherAssignmentError(
            "This teacher is already assigned to this class."
        )
    link = TeacherClass(
        teacher_id=data.teacher_id,
        class_id=data.class_id,
        is_class_teacher=data.is_class_teacher,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


def get_teacher_class_ids(db: Session, teacher_id: uuid.UUID) -> list[uuid.UUID]:
    """Used by the RBAC layer and by attendance/academics services later."""
    rows = db.query(TeacherClass).filter_by(teacher_id=teacher_id).all()
    return [row.class_id for row in rows]
