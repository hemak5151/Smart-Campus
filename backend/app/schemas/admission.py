from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AdmissionInquiryCreate(BaseModel):
    student_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)

    program: str = Field(min_length=2, max_length=150)
    qualification: str | None = Field(default=None, max_length=150)
    message: str | None = None


class AdmissionInquiryResponse(BaseModel):
    inquiry_id: int
    tracking_code: str
    student_name: str
    email: EmailStr
    phone: str
    program: str
    qualification: str | None
    message: str | None
    category: str
    status: str
    assigned_to: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdmissionInquiryStatusUpdate(BaseModel):
    status: str
    assigned_to: int | None = None


class AdmissionFollowUpCreate(BaseModel):
    notes: str = Field(min_length=2)
    next_followup_at: datetime | None = None


class AdmissionFollowUpResponse(BaseModel):
    followup_id: int
    inquiry_id: int
    officer_id: int
    notes: str
    next_followup_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdmissionInquiryTracking(BaseModel):
    tracking_code: str
    status: str
    program: str
    category: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)