from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class RequisitionCreate(BaseModel):
    category: str = Field(min_length=2, max_length=40)
    item_name: str = Field(min_length=2, max_length=150)
    quantity: int = Field(ge=1)
    estimated_cost: Decimal | None = Field(default=None, ge=0)
    justification: str = Field(min_length=5)


class RequisitionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    requisition_id: int
    user_id: int
    category: str
    item_name: str
    quantity: int
    estimated_cost: Decimal | None
    justification: str
    status: str
    remarks: str | None
    reviewed_by: int | None
    assigned_to: int | None = None
    created_at: datetime
    updated_at: datetime


class RequisitionStatusUpdate(BaseModel):
    status: str
    remarks: str | None = None