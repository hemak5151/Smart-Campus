from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class StaffRequestCreate(BaseModel):
    category: str = Field(min_length=2, max_length=30)
    subject: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5)


class StaffRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    request_id: int
    user_id: int
    category: str
    subject: str
    description: str
    status: str
    remarks: str | None
    reviewed_by: int | None
    assigned_to: int | None = None
    created_at: datetime
    updated_at: datetime
    


class StaffRequestStatusUpdate(BaseModel):
    status: str
    remarks: str | None = None