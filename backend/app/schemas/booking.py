from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class RoomCreate(BaseModel):
    building_id: int
    room_number: str = Field(min_length=1, max_length=30)
    room_name: str | None = Field(default=None, max_length=150)
    room_type: str = Field(min_length=2, max_length=30)
    floor_number: int | None = None
    capacity: int = Field(gt=0)
    description: str | None = None


class RoomResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    room_id: int
    building_id: int
    room_number: str
    room_name: str | None
    room_type: str
    floor_number: int | None
    capacity: int
    description: str | None
    availability_status: str
    is_active: bool
    is_available: bool

class BookingCreate(BaseModel):
    room_id: int
    user_id: int
    booking_date: datetime
    start_time: datetime
    end_time: datetime
    purpose: str = Field(min_length=3, max_length=255)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    booking_id: int
    room_id: int
    user_id: int
    booking_date: datetime
    start_time: datetime
    end_time: datetime
    purpose: str
    status: str


class BookingStatusUpdate(BaseModel):
    status: str
class BookingConflictResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    conflict_id: int
    booking_id: int | None
    conflicting_booking_id: int | None
    resource_id: int | None
    conflict_type: str
    conflict_description: str | None
    resolution_status: str
    detected_at: datetime
    resolved_at: datetime | None


class BookingConflictResolutionUpdate(BaseModel):
    resolution_status: str = Field(pattern="^(RESOLVED|IGNORED)$")