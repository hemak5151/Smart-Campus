from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    notification_id: int
    recipient_id: int
    template_id: int | None
    notification_title: str
    message: str
    channel: str
    delivery_status: str
    related_module: str | None
    related_record_id: int | None
    scheduled_at: datetime | None
    sent_at: datetime | None
    read_at: datetime | None
    created_at: datetime | None
