
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserListItem(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    employee_code: str | None = None
    designation: str | None = None
    department_id: int | None = None
    account_status: str
    roles: list[str] = Field(default_factory=list)
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class UserListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    users: list[UserListItem]

class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    employee_code: str | None = Field(default=None, max_length=30)
    designation: str | None = Field(default=None, max_length=100)
    department_id: int | None = None
    role_ids: list[int] = Field(min_length=1)

class UserUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    employee_code: str | None = Field(default=None, max_length=30)
    designation: str | None = Field(default=None, max_length=100)
    department_id: int | None = None

class UserRoleAssignRequest(BaseModel):
    role_id: int = Field(gt=0)

class UserDetailResponse(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    employee_code: str | None = None
    designation: str | None = None
    department_id: int | None = None
    account_status: str
    roles: list[str] = Field(default_factory=list)
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
