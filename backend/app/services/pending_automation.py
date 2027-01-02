
import logging
from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session
from apscheduler.schedulers.background import BackgroundScheduler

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
    (
        StaffRequest,
        "request_id",
        "STAFF_REQUEST",
        "STAFF_REQUEST",
        "subject",
        ["PENDING"],
    ),
    (
        MaintenanceComplaint,
        "complaint_id",
        "MAINTENANCE_COMPLAINT",
        "COMPLAINT",
        "subject",
        ["OPEN", "IN_PROGRESS"],
    ),
    (
        ResourceRequisition,
        "requisition_id",
        "RESOURCE_REQUISITION",
        "REQUISITION",
        "item_name",
        ["PENDING"],
    ),
    (
        EventApproval,
        "event_id",
        "EVENT_APPROVAL",
        "EVENT",
        "event_name",
        ["PENDING"],
    ),
]


CATEGORY_ALIASES = {
    "LEAVE": "Administrative",
    "ADMINISTRATIVE": "Administrative",
    "ACADEMIC": "Academic Support",
    "INFRASTRUCTURE": "Infrastructure",
    "IT": "Infrastructure",
    "IT SUPPORT": "IT Support",
    "NETWORK": "Infrastructure",
    "ELECTRICAL": "Maintenance",
    "FURNITURE": "Maintenance",
    "PLUMBING": "Maintenance",
    "CLEANING": "Maintenance",
}


# ---------------------------------------------------------
# DATETIME NORMALIZATION
# ---------------------------------------------------------

def normalize_datetime(value):
    if value is None:
        return None

    if value.tzinfo is not None:
        return value.replace(tzinfo=None)

    return value


# ---------------------------------------------------------
# NOTIFICATIONS
# ---------------------------------------------------------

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
        db,
        recipient_id,
        module,
        record_id,
        title,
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


# ---------------------------------------------------------
# REQUEST CATEGORY
# ---------------------------------------------------------

def get_category_id(db: Session, category_name: str):
    category = db.query(RequestCategory).filter(
        RequestCategory.category_name.ilike(category_name),
        RequestCategory.is_active == True,
    ).first()

    return category.category_id if category else None


# ---------------------------------------------------------
# ASSIGNMENT CONDITION EVALUATION
# ---------------------------------------------------------

def assignment_conditions_match(rule, record):
    conditions = rule.conditions or {}

    if not isinstance(conditions, dict):
        return False

    allowed_fields = {
        "status",
        "category",
        "subject",
        "description",
        "location",
    }

    for field, expected in conditions.items():

        if field == "seed_data":
            continue

        if field not in allowed_fields:
            return False

        actual = getattr(record, field, None)

        if isinstance(expected, dict):

            for operator, value in expected.items():

                if operator == "eq":
                    matched = actual == value

                elif operator == "ne":
                    matched = actual != value

                elif operator == "in":
                    matched = (
                        actual in value
                        if isinstance(value, list)
                        else False
                    )

                elif operator == "not_in":
                    matched = (
                        actual not in value
                        if isinstance(value, list)
                        else False
                    )

                elif operator == "contains":
                    matched = (
                        isinstance(actual, str)
                        and str(value) in actual
                    )

                elif operator == "icontains":
                    matched = (
                        isinstance(actual, str)
                        and str(value).casefold()
                        in actual.casefold()
                    )

                else:
                    return False

                if not matched:
                    return False

        else:
            if (
                isinstance(actual, str)
                and isinstance(expected, str)
            ):
                if actual.casefold() != expected.casefold():
                    return False

            elif actual != expected:
                return False

    return True


# ---------------------------------------------------------
# ASSIGNMENT RULE MATCHING
# ---------------------------------------------------------

def get_matching_assignment_rule(
    db: Session,
    module_code: str,
    category: str,
    department_id: int | None,
    record=None,
):
    mapped_category = CATEGORY_ALIASES.get(
        category.strip().upper(),
        category.strip(),
    )

    category_id = get_category_id(
        db,
        mapped_category,
    )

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

        if not assignment_conditions_match(rule, record):
            continue

        return rule

    return None


# ---------------------------------------------------------
# ELIGIBLE ASSIGNEES
# ---------------------------------------------------------

def get_target_users(
    db: Session,
    role_id: int | None = None,
    user_id: int | None = None,
    department_id: int | None = None,
    role_code: str | None = None,
):
    query = db.query(User).filter(
        User.account_status == "ACTIVE"
    )

    if user_id is not None:
        query = query.filter(
            User.user_id == user_id
        )

    if role_id is not None or role_code is not None:

        query = (
            query.join(
                UserRole,
                User.user_id == UserRole.user_id,
            )
            .join(
                Role,
                UserRole.role_id == Role.role_id,
            )
            .filter(
                Role.is_active == True
            )
        )

        if role_id is not None:
            query = query.filter(
                UserRole.role_id == role_id
            )

        if role_code is not None:
            query = query.filter(
                Role.role_code == role_code
            )

    if (
        role_id is None
        and role_code is None
        and user_id is None
    ):
        return []

    if department_id is not None:
        query = query.filter(
            User.department_id == department_id
        )

    return (
        query.distinct()
        .order_by(User.user_id.asc())
        .all()
    )


# ---------------------------------------------------------
# FAIR WORKLOAD DISTRIBUTION
# ---------------------------------------------------------

def get_assignment_workload(
    db: Session,
    user_id: int,
) -> int:

    staff_load = db.query(StaffRequest).filter(
        StaffRequest.assigned_to == user_id,
        StaffRequest.status.in_(
            ["PENDING", "APPROVED"]
        ),
    ).count()

    complaint_load = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.assigned_to == user_id,
        MaintenanceComplaint.status.in_(
            ["OPEN", "IN_PROGRESS"]
        ),
    ).count()

    return staff_load + complaint_load


def get_total_assignment_count(
    db: Session,
    user_id: int,
) -> int:

    request_count = db.query(StaffRequest).filter(
        StaffRequest.assigned_to == user_id
    ).count()

    complaint_count = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.assigned_to == user_id
    ).count()

    return request_count + complaint_count


def get_last_assignment_time(
    db: Session,
    user_id: int,
):
    request_time = db.query(
        func.max(StaffRequest.created_at)
    ).filter(
        StaffRequest.assigned_to == user_id
    ).scalar()

    complaint_time = db.query(
        func.max(MaintenanceComplaint.created_at)
    ).filter(
        MaintenanceComplaint.assigned_to == user_id
    ).scalar()

    timestamps = [
        value
        for value in [request_time, complaint_time]
        if value is not None
    ]

    return max(timestamps) if timestamps else datetime.min


def select_fair_assignee(db: Session, targets):

    if not targets:
        return None

    return min(
        targets,
        key=lambda user: (
            get_assignment_workload(db, user.user_id),
            get_total_assignment_count(db, user.user_id),
            get_last_assignment_time(db, user.user_id),
            user.user_id,
        ),
    )


# ---------------------------------------------------------
# COMPLAINT ASSIGNEES
# ---------------------------------------------------------

def get_complaint_assignees(
    db: Session,
    requester: User,
):
    if requester.department_id is None:
        return []

    targets = get_target_users(
        db,
        role_code="STAFF",
        department_id=requester.department_id,
    )

    return [
        target
        for target in targets
        if target.user_id != requester.user_id
    ]


# ---------------------------------------------------------
# AUTOMATIC TASK ASSIGNMENT
# ---------------------------------------------------------

def process_assignment_rules(db: Session):

    # -----------------------------------------------------
    # STAFF REQUESTS
    # -----------------------------------------------------

    staff_requests = db.query(StaffRequest).filter(
        StaffRequest.status.in_(
            ["PENDING", "APPROVED"]
        ),
        StaffRequest.assigned_to.is_(None),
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
            record,
        )

        if not rule:
            continue

        targets = get_target_users(
            db,
            role_code="STAFF",
            user_id=rule.assign_to_user_id,
            department_id=requester.department_id,
        )

        targets = [
            target
            for target in targets
            if target.user_id != requester.user_id
        ]

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        record.assigned_to = assignee.user_id

        send_notification_once(
            db,
            assignee.user_id,
            "Task Assignment",
            (
                f"Staff request '{record.subject}' "
                f"has been assigned to you under "
                f"assignment rule '{rule.rule_name}'."
            ),
            "STAFF_REQUEST",
            record.request_id,
        )

        db.flush()

    # -----------------------------------------------------
    # MAINTENANCE COMPLAINTS
    # -----------------------------------------------------

    complaints = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.status.in_(
            ["OPEN", "IN_PROGRESS"]
        ),
        MaintenanceComplaint.assigned_to.is_(None),
    ).order_by(
        MaintenanceComplaint.created_at.asc()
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
            record,
        )

        if not rule:
            continue

        targets = get_complaint_assignees(
            db,
            requester,
        )

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        record.assigned_to = assignee.user_id

        if record.status == "OPEN":
            record.status = "IN_PROGRESS"

        send_notification_once(
            db,
            assignee.user_id,
            "Complaint Assigned",
            (
                f"Complaint '{record.subject}' "
                f"has been assigned to you under "
                f"assignment rule '{rule.rule_name}'."
            ),
            "COMPLAINT",
            record.complaint_id,
        )

        db.flush()

    # -----------------------------------------------------
    # RESOURCE REQUISITIONS
    # -----------------------------------------------------

    requisitions = db.query(ResourceRequisition).filter(
        ResourceRequisition.status == "PENDING",
        ResourceRequisition.assigned_to.is_(None),
    ).all()

    for record in requisitions:

        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        rule = get_matching_assignment_rule(
            db,
            "RESOURCE_REQUISITION",
            record.category,
            requester.department_id,
            record,
        )

        if not rule:
            continue

        targets = get_target_users(
            db,
            role_id=rule.assign_to_role_id,
            user_id=rule.assign_to_user_id,
            department_id=(
                rule.department_id
                if rule.department_id is not None
                else requester.department_id
            ),
        )

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        record.assigned_to = assignee.user_id

        send_notification_once(
            db,
            assignee.user_id,
            "Requisition Assigned",
            (
                f"Resource requisition '{record.item_name}' "
                f"has been assigned to you under "
                f"assignment rule '{rule.rule_name}'."
            ),
            "REQUISITION",
            record.requisition_id,
        )

        db.flush()

    # -----------------------------------------------------
    # EVENT APPROVALS
    # -----------------------------------------------------

    events = db.query(EventApproval).filter(
        EventApproval.status == "PENDING",
        EventApproval.assigned_to.is_(None),
    ).all()

    for record in events:

        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        rule = get_matching_assignment_rule(
            db,
            "EVENT_APPROVAL",
            record.event_type,
            requester.department_id,
            record,
        )

        if not rule:
            continue

        targets = get_target_users(
            db,
            role_id=rule.assign_to_role_id,
            user_id=rule.assign_to_user_id,
            department_id=(
                rule.department_id
                if rule.department_id is not None
                else requester.department_id
            ),
        )

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        record.assigned_to = assignee.user_id

        send_notification_once(
            db,
            assignee.user_id,
            "Event Assigned",
            (
                f"Event '{record.event_name}' "
                f"has been assigned to you under "
                f"assignment rule '{rule.rule_name}'."
            ),
            "EVENT",
            record.event_id,
        )

        db.flush()


# ---------------------------------------------------------
# ONE-TIME ACTIVE COMPLAINT REDISTRIBUTION
# ---------------------------------------------------------

def preview_active_complaint_redistribution(db: Session):

    complaints = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.status.in_(
            ["OPEN", "IN_PROGRESS"]
        ),
        MaintenanceComplaint.assigned_to.isnot(None),
    ).order_by(
        MaintenanceComplaint.created_at.asc()
    ).all()

    preview = []

    for record in complaints:

        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        assignment_rule = get_matching_assignment_rule(
            db,
            "MAINTENANCE_COMPLAINT",
            record.category,
            requester.department_id,
            record,
        )

        if not assignment_rule:
            continue

        targets = get_complaint_assignees(
            db,
            requester,
        )

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        preview.append({
            "complaint_id": record.complaint_id,
            "subject": record.subject,
            "status": record.status,
            "department_id": requester.department_id,
            "previous_assignee": record.assigned_to,
            "proposed_assignee": assignee.user_id,
        })

        # Simulate the proposed workload for subsequent records.
        # This preview does not modify database records.
        assignee._preview_workload = (
            getattr(assignee, "_preview_workload", 0) + 1
        )

    return preview


def redistribute_active_complaints(db: Session):

    complaints = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.status.in_(
            ["OPEN", "IN_PROGRESS"]
        ),
        MaintenanceComplaint.assigned_to.isnot(None),
    ).order_by(
        MaintenanceComplaint.created_at.asc()
    ).all()

    redistributed = 0

    for record in complaints:

        requester = db.query(User).filter(
            User.user_id == record.user_id
        ).first()

        if not requester:
            continue

        assignment_rule = get_matching_assignment_rule(
            db,
            "MAINTENANCE_COMPLAINT",
            record.category,
            requester.department_id,
            record,
        )

        if not assignment_rule:
            continue

        targets = get_complaint_assignees(
            db,
            requester,
        )

        assignee = select_fair_assignee(
            db,
            targets,
        )

        if not assignee:
            continue

        previous_assignee = record.assigned_to

        if previous_assignee == assignee.user_id:
            continue

        record.assigned_to = assignee.user_id

        send_notification_once(
            db,
            assignee.user_id,
            "Complaint Reassigned",
            (
                f"Complaint '{record.subject}' "
                f"has been reassigned to you through "
                f"department workload balancing."
            ),
            "COMPLAINT",
            record.complaint_id,
        )

        redistributed += 1
        db.flush()

    return redistributed


# ---------------------------------------------------------
# PENDING REQUEST REMINDERS
# ---------------------------------------------------------

def process_request_reminders(
    db: Session,
    now: datetime,
):

    for (
        model,
        id_field,
        module_code,
        notification_module,
        title_field,
        statuses,
    ) in MODULES:

        records = db.query(model).filter(
            model.status.in_(statuses)
        ).all()

        for record in records:

            created_at = normalize_datetime(
                record.created_at
            )

            if created_at is None:
                continue

            if now - created_at < timedelta(
                hours=REMINDER_HOURS
            ):
                continue

            subject = getattr(
                record,
                title_field,
            )

            record_id = getattr(
                record,
                id_field,
            )

            send_notification_once(
                db,
                record.user_id,
                "Pending Request Reminder",
                (
                    f"Your "
                    f"{module_code.lower().replace('_', ' ')} "
                    f"'{subject}' is still pending. "
                    f"Please follow up with the administration."
                ),
                notification_module,
                record_id,
            )


# ---------------------------------------------------------
# ESCALATION RULE PROCESSING
# ---------------------------------------------------------

def process_escalation_rules(
    db: Session,
    now: datetime,
):

    rules = db.query(EscalationRule).filter(
        EscalationRule.is_active == True
    ).order_by(
        EscalationRule.escalation_level.asc()
    ).all()

    module_lookup = {
        module_code: (
            model,
            id_field,
            notification_module,
            title_field,
            statuses,
        )
        for (
            model,
            id_field,
            module_code,
            notification_module,
            title_field,
            statuses,
        ) in MODULES
    }

    for rule in rules:

        module_data = module_lookup.get(
            rule.module_code
        )

        if not module_data:
            continue

        (
            model,
            id_field,
            notification_module,
            title_field,
            statuses,
        ) = module_data

        records = db.query(model).filter(
            model.status.in_(statuses)
        ).all()

        for record in records:

            created_at = normalize_datetime(
                record.created_at
            )

            if created_at is None:
                continue

            age_minutes = (
                now - created_at
            ).total_seconds() / 60

            if age_minutes < rule.threshold_minutes:
                continue

            record_id = getattr(
                record,
                id_field,
            )

            already_escalated = db.query(
                EscalationHistory
            ).filter(
                EscalationHistory.escalation_rule_id
                == rule.escalation_rule_id,
                EscalationHistory.module_code
                == rule.module_code,
                EscalationHistory.record_id
                == record_id,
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

            subject = getattr(
                record,
                title_field,
            )

            previous_assignee = (
                record.assigned_to
                if isinstance(
                    record,
                    (
                        StaffRequest,
                        MaintenanceComplaint,
                    ),
                )
                else None
            )

            new_assignee = None
            action = rule.escalation_action

            if action in (
                "NOTIFY",
                "NOTIFY_AND_REASSIGN",
            ):

                for target in targets:

                    send_notification_once(
                        db,
                        target.user_id,
                        (
                            f"Task Escalation - Level "
                            f"{rule.escalation_level}"
                        ),
                        (
                            f"The item '{subject}' in "
                            f"{rule.module_code} has crossed "
                            f"the configured escalation "
                            f"threshold of "
                            f"{rule.threshold_minutes} minutes. "
                            f"Please review it."
                        ),
                        notification_module,
                        record_id,
                    )

            if action in (
                "REASSIGN",
                "NOTIFY_AND_REASSIGN",
            ):

                if isinstance(
                    record,
                    (
                        StaffRequest,
                        MaintenanceComplaint,
                    ),
                ):

                    requester = db.query(User).filter(
                        User.user_id == record.user_id
                    ).first()

                    if requester:

                        module_code = (
                            "STAFF_REQUEST"
                            if isinstance(record, StaffRequest)
                            else "MAINTENANCE_COMPLAINT"
                        )

                        assignment_rule = (
                            get_matching_assignment_rule(
                                db,
                                module_code,
                                record.category,
                                requester.department_id,
                                record,
                            )
                        )

                        if assignment_rule:

                            if isinstance(
                                record,
                                MaintenanceComplaint,
                            ):
                                eligible_targets = (
                                    get_complaint_assignees(
                                        db,
                                        requester,
                                    )
                                )
                            else:
                                eligible_targets = get_target_users(
                                    db,
                                    role_code="STAFF",
                                    user_id=(
                                        assignment_rule.assign_to_user_id
                                    ),
                                    department_id=(
                                        requester.department_id
                                    ),
                                )

                                eligible_targets = [
                                    target
                                    for target in eligible_targets
                                    if target.user_id != requester.user_id
                                ]

                            eligible_targets = [
                                target
                                for target in eligible_targets
                                if target.user_id != record.assigned_to
                            ]

                            assignee = select_fair_assignee(
                                db,
                                eligible_targets,
                            )

                            if assignee:

                                new_assignee = assignee.user_id
                                record.assigned_to = new_assignee

                                send_notification_once(
                                    db,
                                    new_assignee,
                                    "Task Reassigned",
                                    (
                                        f"'{subject}' has been "
                                        f"reassigned to you through "
                                        f"the escalation process."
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
                    f"Record exceeded "
                    f"{rule.threshold_minutes} minutes "
                    f"under rule '{rule.rule_name}'."
                ),
            )

            db.add(history)
            db.flush()


# ---------------------------------------------------------
# MAIN AUTOMATION FUNCTION
# ---------------------------------------------------------

def check_pending_requests():

    db = SessionLocal()

    try:

        now = datetime.now()

        process_assignment_rules(db)

        process_request_reminders(
            db,
            now,
        )

        process_escalation_rules(
            db,
            now,
        )

        db.commit()

        logger.info(
            "Pending request automation completed."
        )

    except Exception:

        db.rollback()

        logger.exception(
            "Pending request automation failed."
        )

    finally:

        db.close()


# ---------------------------------------------------------
# SCHEDULER
# ---------------------------------------------------------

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

        logger.info(
            "Pending request scheduler started."
        )


def stop_pending_scheduler():

    if scheduler.running:

        scheduler.shutdown(wait=False)

        logger.info(
            "Pending request scheduler stopped."
        )
