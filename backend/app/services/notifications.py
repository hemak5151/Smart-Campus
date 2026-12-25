from datetime import datetime

from sqlalchemy.orm import Session

from app.models import Notification


def create_notification(
    db: Session,
    recipient_id: int,
    title: str,
    message: str,
    related_module: str | None = None,
    related_record_id: int | None = None,
):
    notification = Notification(
        recipient_id=recipient_id,
        notification_title=title,
        message=message,
        channel="IN_APP",
        delivery_status="SENT",
        related_module=related_module,
        related_record_id=related_record_id,
        sent_at=datetime.now(),
    )

    db.add(notification)
    return notification