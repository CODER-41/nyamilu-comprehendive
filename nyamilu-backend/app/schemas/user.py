import uuid
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.user import UserRole, UserStatus


class UserBase(BaseModel):
    full_name: str
    email: str | None = None
    phone: str | None = None
    role: UserRole


class UserCreate(UserBase):
    password: str = Field(min_length=8)

    @model_validator(mode="after")
    def require_login_identifier(self):
        if not (self.email or self.phone):
            raise ValueError("At least one of email or phone is required.")
        return self


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    status: UserStatus
