import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import func, or_

from app.db.database import SessionLocal
from app.models import (
    User,
    Role,
    UserRole,
    Notification,
    StaffRequest,
    MaintenanceComplaint,
    ResourceRequisition,
    EventApproval,
)
from app.services.notifications import create_notification

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler(timezone="Asia/Kolkata")

REMINDER_HOURS = 24
ESCALATION_HOURS = 48


def notification_exists(db, recipient_id, module, record_id, title):
    return db.query(Notification).filter(
        Notification.recipient_id == recipient_id,
        Notification.related_module == module,
        Notification.related_record_id == record_id,
        Notification.notification_title == title,
    ).first() is not None


def get_admin_ids(db):
    return [
        user_id
        for (user_id,) in db.query(UserRole.user_id)
        .join(Role, UserRole.role_id == Role.role_id)
        .filter(
            Role.is_active == True,
            or_(
                func.lower(Role.role_name) == "admin",
                func.lower(Role.role_code) == "admin",
            ),
        )
        .distinct()
        .all()
    ]


def check_pending_requests():
    db = SessionLocal()

    try:
        now = datetime.now()

        modules = [
            (StaffRequest, "request_id", "STAFF_REQUEST", "subject", ["PENDING"]),
            (MaintenanceComplaint, "complaint_id", "COMPLAINT", "subject", ["OPEN"]),
            (ResourceRequisition, "requisition_id", "REQUISITION", "item_name", ["PENDING"]),
            (EventApproval, "event_id", "EVENT", "event_name", ["PENDING"]),
        ]

        admin_ids = get_admin_ids(db)

        for model, id_field, module, title_field, statuses in modules:
            records = db.query(model).filter(
                model.status.in_(statuses)
            ).all()

            for record in records:
                created_at = record.created_at

                if created_at is None:
                    continue

                if created_at.tzinfo is not None:
                    created_at = created_at.replace(tzinfo=None)

                age = now - created_at
                record_id = getattr(record, id_field)
                subject = getattr(record, title_field)
                requester_id = record.user_id

                if age >= timedelta(hours=REMINDER_HOURS):
                    title = "Pending Request Reminder"

                    if not notification_exists(
                        db, requester_id, module, record_id, title
                    ):
                        create_notification(
                            db=db,
                            recipient_id=requester_id,
                            title=title,
                            message=(
                                f"Your {module.lower().replace('_', ' ')} "
                                f"'{subject}' is still pending. "
                                "Please follow up with the administration."
                            ),
                            related_module=module,
                            related_record_id=record_id,
                        )
                        db.flush()

                if age >= timedelta(hours=ESCALATION_HOURS):
                    title = "Pending Request Escalation"

                    for admin_id in admin_ids:
                        if not notification_exists(
                            db, admin_id, module, record_id, title
                        ):
                            create_notification(
                                db=db,
                                recipient_id=admin_id,
                                title=title,
                                message=(
                                    f"The {module.lower().replace('_', ' ')} "
                                    f"'{subject}' has remained pending for "
                                    "more than 48 hours. Please review it."
                                ),
                                related_module=module,
                                related_record_id=record_id,
                            )
                            db.flush()

        db.commit()
        logger.info("Pending request automation completed.")

    except Exception:
        db.rollback()
        logger.exception("Pending request automation failed.")

    finally:
        db.close()


def start_pending_scheduler():
    if not scheduler.running:
        scheduler.add_job(
            check_pending_requests,
            trigger="interval",
            hours=1,
            id="pending_request_automation",
            replace_existing=True,
            next_run_time=datetime.now(),
        )
        scheduler.start()
        logger.info("Pending request scheduler started.")


def stop_pending_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("Pending request scheduler stopped.")
