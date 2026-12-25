
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RoleResponse(BaseModel):
    role_name: str
    role_code: str

    model_config = ConfigDict(from_attributes=True)


class CurrentUserResponse(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    account_status: str
    department_id: int | None = None
    roles: list[RoleResponse] = Field(default_factory=list)
