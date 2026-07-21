"""
Business logic for classes/teacher_classes. See design.md section 1
("routers stay thin") and schema.md 2.3/2.4.
"""
import uuid

from sqlalchemy.orm import Session

from app.models.class_ import SchoolClass, ClassStatus, TeacherClass
from app.schemas.class_ import ClassCreate, TeacherClassAssign


def create_class(db: Session, data: ClassCreate) -> SchoolClass:
    obj = SchoolClass(grade_level=data.grade_level, stream_label=data.stream_label)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def list_classes(db: Session) -> list[SchoolClass]:
    return db.query(SchoolClass).filter(SchoolClass.status == ClassStatus.active).all()


def assign_teacher(db: Session, data: TeacherClassAssign) -> TeacherClass:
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