from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class ComplaintCreate(BaseModel):
    category: str = Field(min_length=2, max_length=30)
    subject: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5)
    location: str = Field(min_length=2, max_length=255)


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    complaint_id: int
    user_id: int
    assigned_to: int | None
    category: str
    subject: str
    description: str
    location: str
    status: str
    remarks: str | None
    created_at: datetime
    updated_at: datetime


class ComplaintAssignment(BaseModel):
    assigned_to: int


class ComplaintStatusUpdate(BaseModel):
    status: str
    remarks: str | None = None