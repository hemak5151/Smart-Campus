
import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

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
    RequestCategory,
    AssignmentRule,
    EscalationRule,
    EscalationHistory,
)
from app.services.notifications import create_notification

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler(timezone="Asia/Kolkata")

REMINDER_HOURS = 24

MODULES = [
    (StaffRequest, "request_id", "STAFF_REQUEST", "STAFF_REQUEST",
     "subject", ["PENDING"]),
    (MaintenanceComplaint, "complaint_id", "MAINTENANCE_COMPLAINT",
     "COMPLAINT", "subject", ["OPEN", "IN_PROGRESS"]),
    (ResourceRequisition, "requisition_id", "RESOURCE_REQUISITION",
     "REQUISITION", "item_name", ["PENDING"]),
    (EventApproval, "event_id", "EVENT_APPROVAL",
     "EVENT", "event_name", ["PENDING"]),
]

CATEGORY_ALIASES = {
    "LEAVE": "Administrative",
    "ADMINISTRATIVE": "Administrative",
    "ACADEMIC": "Academic Support",
    "INFRASTRUCTURE": "Infrastructure",
    "IT SUPPORT": "IT Support",
    "NETWORK": "Infrastructure",
    "ELECTRICAL": "Maintenance",
    "FURNITURE": "Maintenance",
    "PLUMBING": "Maintenance",
    "CLEANING": "Maintenance",
}


def normalize_datetime(value):
    if value is None:
        return None

    if value.tzinfo is not None:
        return value.replace(tzinfo=None)

    return value


def notification_exists(
    db: Session,
    recipient_id: int,
    module: str,
    record_id: int,
    title: str,
):
    return db.query(Notification).filter(
        Notification.recipient_id == recipient_id,
        Notification.related_module == module,
        Notification.related_record_id == record_id,
        Notification.notification_title == title,
    ).first() is not None


def send_notification_once(
    db: Session,
    recipient_id: int,
    title: str,
    message: str,
    module: str,
    record_id: int,
):
    if notification_exists(
        db, recipient_id, module, record_id, title
    ):
        return False

    create_notification(
        db=db,
        recipient_id=recipient_id,
        title=title,
        message=message,
        related_module=module,
        related_record_id=record_id,
    )
    db.flush()
    return True


def get_category_id(db: Session, category_name: str):
    category = db.query(RequestCategory).filter(
        RequestCategory.category_name.ilike(category_name),
        RequestCategory.is_active == True,
    ).first()

    return category.category_id if category else None


def get_matching_assignment_rule(
    db: Session,
    module_code: str,
    category: str,
    department_id: int | None,
):
    mapped_category = CATEGORY_ALIASES.get(
        category.strip().upper(), category.strip()
    )

    category_id = get_category_id(db, mapped_category)

    rules = db.query(AssignmentRule).filter(
        AssignmentRule.module_code == module_code,
        AssignmentRule.is_active == True,
    ).order_by(
        AssignmentRule.priority.asc(),
        AssignmentRule.rule_id.asc(),
    ).all()

    for rule in rules:
        if rule.request_category_id is not None:
            if rule.request_category_id != category_id:
                continue

        if rule.department_id is not None:
            if rule.department_id != department_id:
                continue

        return rule

    return None


def get_target_users(
    db: Session,
    role_id: int | None = None,
    user_id: int | None = None,
    department_id: int | None = None,
):
    query = db.query(User).filter(
        User.account_status == "ACTIVE"
    )

    if user_id is not None:
        query = query.filter(User.user_id == user_id)

    elif role_id is not None:
        query = (
            query.join(UserRole, User.user_id == UserRole.user_id)
            .join(Role, UserRole.role_id == Role.role_id)
            .filter(
                UserRole.role_id == role_id,
                Role.is_active == True,
            )
        )

    else:
        return []

    if department_id is not None:
        query = query.filter(User.department_id == department_id)

    return query.distinct().order_by(User.user_id.asc()).all()


def process_assignment_rules(db: Session):
    # Staff requests: route to the configured HOD/user through notification.
    staff_requests = db.query(StaffRequest).filter(
        StaffRequest.status == "PENDING"
    ).all()

    for record in staff_requests:
        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        rule = get_matching_assignment_rule(
            db,
            "STAFF_REQUEST",
            record.category,
            requester.department_id,
        )

        if not rule:
            continue

        targets = get_target_users(
            db,
            role_id=rule.assign_to_role_id,
            user_id=rule.assign_to_user_id,
            department_id=rule.department_id,
        )

        for target in targets:
            send_notification_once(
                db,
                target.user_id,
                "Task Assignment",
                (
                    f"Staff request '{record.subject}' has been routed "
                    f"to you under assignment rule '{rule.rule_name}'."
                ),
                "STAFF_REQUEST",
                record.request_id,
            )

    # Complaints: assign an actual user because this table has assigned_to.
    complaints = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.status.in_(["OPEN", "IN_PROGRESS"]),
        MaintenanceComplaint.assigned_to.is_(None),
    ).all()

    for record in complaints:
        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        rule = get_matching_assignment_rule(
            db,
            "MAINTENANCE_COMPLAINT",
            record.category,
            requester.department_id,
        )

        if not rule:
            continue

        targets = get_target_users(
            db,
            role_id=rule.assign_to_role_id,
            user_id=rule.assign_to_user_id,
            department_id=rule.department_id,
        )

        if not targets:
            continue

        assignee = targets[0]
        record.assigned_to = assignee.user_id

        if record.status == "OPEN":
            record.status = "IN_PROGRESS"

        send_notification_once(
            db,
            assignee.user_id,
            "Complaint Assigned",
            (
                f"Complaint '{record.subject}' has been assigned to you "
                f"under assignment rule '{rule.rule_name}'."
            ),
            "COMPLAINT",
            record.complaint_id,
        )

        db.flush()


def process_request_reminders(db: Session, now: datetime):
    for model, id_field, module_code, notification_module, title_field, statuses in MODULES:
        records = db.query(model).filter(
            model.status.in_(statuses)
        ).all()

        for record in records:
            created_at = normalize_datetime(record.created_at)

            if created_at is None:
                continue

            if now - created_at < timedelta(hours=REMINDER_HOURS):
                continue

            subject = getattr(record, title_field)
            record_id = getattr(record, id_field)

            send_notification_once(
                db,
                record.user_id,
                "Pending Request Reminder",
                (
                    f"Your {module_code.lower().replace('_', ' ')} "
                    f"'{subject}' is still pending. "
                    "Please follow up with the administration."
                ),
                notification_module,
                record_id,
            )


def process_escalation_rules(db: Session, now: datetime):
    rules = db.query(EscalationRule).filter(
        EscalationRule.is_active == True
    ).order_by(
        EscalationRule.escalation_level.asc()
    ).all()

    module_lookup = {
        module_code: (
            model, id_field, notification_module, title_field, statuses
        )
        for (
            model, id_field, module_code,
            notification_module, title_field, statuses
        ) in MODULES
    }

    for rule in rules:
        module_data = module_lookup.get(rule.module_code)

        if not module_data:
            continue

        model, id_field, notification_module, title_field, statuses = module_data

        records = db.query(model).filter(
            model.status.in_(statuses)
        ).all()

        for record in records:
            created_at = normalize_datetime(record.created_at)

            if created_at is None:
                continue

            age_minutes = (now - created_at).total_seconds() / 60

            if age_minutes < rule.threshold_minutes:
                continue

            record_id = getattr(record, id_field)

            already_escalated = db.query(EscalationHistory).filter(
                EscalationHistory.escalation_rule_id
                == rule.escalation_rule_id,
                EscalationHistory.module_code == rule.module_code,
                EscalationHistory.record_id == record_id,
            ).first()

            if already_escalated:
                continue

            targets = get_target_users(
                db,
                role_id=rule.notify_role_id,
                user_id=rule.notify_user_id,
            )

            if not targets:
                logger.warning(
                    "No escalation recipients for rule %s",
                    rule.rule_name,
                )
                continue

            subject = getattr(record, title_field)
            previous_assignee = (
                record.assigned_to
                if isinstance(record, MaintenanceComplaint)
                else None
            )
            new_assignee = None

            action = rule.escalation_action

            # Notify the configured users/role.
            if action in ("NOTIFY", "NOTIFY_AND_REASSIGN"):
                for target in targets:
                    send_notification_once(
                        db,
                        target.user_id,
                        f"Task Escalation - Level {rule.escalation_level}",
                        (
                            f"The item '{subject}' in {rule.module_code} "
                            f"has crossed the configured escalation "
                            f"threshold of {rule.threshold_minutes} minutes. "
                            f"Please review it."
                        ),
                        notification_module,
                        record_id,
                    )

            # Reassignment is supported only for complaints currently.
            if action in ("REASSIGN", "NOTIFY_AND_REASSIGN"):
                if isinstance(record, MaintenanceComplaint):
                    requester = db.query(User).filter(
                        User.user_id == record.user_id
                    ).first()

                    if requester:
                        assignment_rule = get_matching_assignment_rule(
                            db,
                            "MAINTENANCE_COMPLAINT",
                            record.category,
                            requester.department_id,
                        )

                        if assignment_rule:
                            eligible_targets = get_target_users(
                                db,
                                role_id=assignment_rule.assign_to_role_id,
                                user_id=assignment_rule.assign_to_user_id,
                                department_id=assignment_rule.department_id,
                            )

                            eligible_targets = [
                                target for target in eligible_targets
                                if target.user_id != record.assigned_to
                            ]

                            if eligible_targets:
                                new_assignee = eligible_targets[0].user_id
                                record.assigned_to = new_assignee

                                send_notification_once(
                                    db,
                                    new_assignee,
                                    "Complaint Reassigned",
                                    (
                                        f"Complaint '{subject}' has been "
                                        "reassigned to you through "
                                        "the escalation process."
                                    ),
                                    notification_module,
                                    record_id,
                                )

            history = EscalationHistory(
                escalation_rule_id=rule.escalation_rule_id,
                module_code=rule.module_code,
                record_id=record_id,
                previous_assignee_id=previous_assignee,
                new_assignee_id=new_assignee,
                escalation_level=rule.escalation_level,
                escalation_reason=(
                    f"Record exceeded {rule.threshold_minutes} minutes "
                    f"under rule '{rule.rule_name}'."
                ),
            )

            db.add(history)
            db.flush()


def check_pending_requests():
    db = SessionLocal()

    try:
        now = datetime.now()

        process_assignment_rules(db)
        process_request_reminders(db, now)
        process_escalation_rules(db, now)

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
