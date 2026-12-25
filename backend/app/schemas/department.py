
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class DepartmentCreateRequest(BaseModel):
    department_name: str = Field(min_length=2, max_length=150)
    department_code: str = Field(min_length=2, max_length=20)
    description: str | None = None


class DepartmentUpdateRequest(BaseModel):
    department_name: str | None = Field(
        default=None, min_length=2, max_length=150
    )
    department_code: str | None = Field(
        default=None, min_length=2, max_length=20
    )
    description: str | None = None


class DepartmentResponse(BaseModel):
    department_id: int
    department_name: str
    department_code: str
    description: str | None = None
    is_active: bool
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class DepartmentListResponse(BaseModel):
    total: int
    departments: list[DepartmentResponse]
