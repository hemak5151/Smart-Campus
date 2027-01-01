
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class DepartmentCreateRequest(BaseModel):
    department_name: str = Field(min_length=2, max_length=150)
    department_code: str = Field(min_length=2, max_length=20)
    description: str | None = None
    spending_limit: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )


class DepartmentUpdateRequest(BaseModel):
    department_name: str | None = Field(
        default=None, min_length=2, max_length=150
    )
    department_code: str | None = Field(
        default=None, min_length=2, max_length=20
    )
    description: str | None = None
    spending_limit: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
    )


class DepartmentResponse(BaseModel):
    department_id: int
    department_name: str
    department_code: str
    description: str | None = None
    spending_limit: Decimal | None = None
    is_active: bool
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class DepartmentListResponse(BaseModel):
    total: int
    departments: list[DepartmentResponse]
