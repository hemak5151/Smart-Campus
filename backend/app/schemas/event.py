from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class EventCreate(BaseModel):
    event_name: str = Field(min_length=3, max_length=150)
    event_type: str = Field(min_length=2, max_length=40)
    description: str = Field(min_length=5)
    venue: str = Field(min_length=2, max_length=255)
    start_datetime: datetime
    end_datetime: datetime
    expected_attendees: int = Field(ge=1)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    event_id: int
    user_id: int
    event_name: str
    event_type: str
    description: str
    venue: str
    start_datetime: datetime
    end_datetime: datetime
    expected_attendees: int
    status: str
    remarks: str | None
    reviewed_by: int | None
    assigned_to: int | None = None
    created_at: datetime
    updated_at: datetime


class EventStatusUpdate(BaseModel):
    status: str
    remarks: str | None = None