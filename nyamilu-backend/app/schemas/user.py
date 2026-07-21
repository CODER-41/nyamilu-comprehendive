import uuid
from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole, UserStatus


class UserBase(BaseModel):
    full_name: str
    email: str | None = None
    phone: str | None = None
    role: UserRole


class UserCreate(UserBase):
    password: str


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    status: UserStatus
