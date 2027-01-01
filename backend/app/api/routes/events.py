
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.permissions import require_permission, require_staff_access
from app.db.database import get_db
from app.models import EventApproval, User
from app.schemas.event import (
    EventCreate,
    EventResponse,
    EventStatusUpdate,
)
from app.services.notifications import create_notification
from app.services.approval_workflows import (
    start_configured_approval,
    prevent_direct_approval_bypass,
)

router = APIRouter(
    prefix="/api/v1/events",
    tags=["Event and Activity Approvals"],
)

VALID_EVENT_TYPES = {
    "SEMINAR",
    "WORKSHOP",
    "CULTURAL",
    "SPORTS",
    "TECHNICAL",
    "FEST",
    "OTHER",
}


# -------------------- DEPARTMENT ACCESS HELPERS --------------------

def get_active_role_codes(current_user: User) -> set[str]:
    return {
        user_role.role.role_code
        for user_role in current_user.user_roles
        if user_role.role and user_role.role.is_active
    }


def is_user_admin(current_user: User) -> bool:
    return bool(
        get_active_role_codes(current_user).intersection(
            {"ADMIN", "ADMINISTRATOR"}
        )
    )


def is_user_hod(current_user: User) -> bool:
    return "HOD" in get_active_role_codes(current_user)


def enforce_hod_event_access(
    db: Session,
    current_user: User,
    event: EventApproval,
):
    if is_user_admin(current_user):
        return

    if not is_user_hod(current_user):
        return

    if current_user.department_id is None:
        raise HTTPException(
            status_code=403,
            detail="Your HOD account is not assigned to a department.",
        )

    creator = db.query(User).filter(
        User.user_id == event.user_id
    ).first()

    if creator is None or creator.department_id is None:
        raise HTTPException(
            status_code=403,
            detail="The event creator is not assigned to a department.",
        )

    if creator.department_id != current_user.department_id:
        raise HTTPException(
            status_code=403,
            detail="You can manage events only within your department.",
        )


# -------------------- EVENT APIs --------------------

@router.post("/", response_model=EventResponse, status_code=201)
def create_event(
    data: EventCreate,
    current_user: User = Depends(require_permission("EVENT_CREATE")),
    db: Session = Depends(get_db),
):
    event_type = data.event_type.upper()

    if event_type not in VALID_EVENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid event type.",
        )

    if data.end_datetime <= data.start_datetime:
        raise HTTPException(
            status_code=400,
            detail="Event end time must be after start time.",
        )

    event = EventApproval(
        user_id=current_user.user_id,
        event_name=data.event_name,
        event_type=event_type,
        description=data.description,
        venue=data.venue,
        start_datetime=data.start_datetime,
        end_datetime=data.end_datetime,
        expected_attendees=data.expected_attendees,
    )

    db.add(event)
    db.flush()

    start_configured_approval(
        db=db,
        module_code="EVENT",
        subject_type="EVENT",
        subject_id=event.event_id,
        initiated_by=current_user.user_id,
    )

    db.commit()
    db.refresh(event)

    return event


@router.get("/", response_model=list[EventResponse])
def get_my_events(
    current_user: User = Depends(require_permission("EVENT_VIEW")),
    db: Session = Depends(get_db),
):
    return (
        db.query(EventApproval)
        .filter(EventApproval.user_id == current_user.user_id)
        .order_by(EventApproval.created_at.desc())
        .all()
    )


@router.get("/all", response_model=list[EventResponse])
def get_all_events(
    current_user: User = Depends(require_permission("EVENT_VIEW")),
    db: Session = Depends(get_db),
):
    query = db.query(EventApproval)

    if is_user_admin(current_user):
        pass

    elif is_user_hod(current_user):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        query = (
            query
            .join(User, EventApproval.user_id == User.user_id)
            .filter(
                User.department_id == current_user.department_id
            )
        )

    return (
        query
        .order_by(EventApproval.created_at.desc())
        .all()
    )


@router.patch("/{event_id}/status", response_model=EventResponse)
def update_event_status(
    event_id: int,
    data: EventStatusUpdate,
    current_user: User = Depends(require_permission("EVENT_APPROVE")),
    db: Session = Depends(get_db),
):
    event = (
        db.query(EventApproval)
        .filter(EventApproval.event_id == event_id)
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Event not found.",
        )

    # HOD can manage only events created within their department.
    enforce_hod_event_access(db, current_user, event)

    new_status = data.status.upper()

    if new_status in {"APPROVED", "REJECTED"}:
        prevent_direct_approval_bypass(
            db=db,
            subject_type="EVENT",
            subject_id=event.event_id,
        )

    allowed_transitions = {
        "PENDING": {"APPROVED", "REJECTED"},
    }

    if new_status not in allowed_transitions.get(event.status, set()):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change event status from "
                f"{event.status} to {new_status}."
            ),
        )

    event.status = new_status
    event.remarks = data.remarks
    event.reviewed_by = current_user.user_id

    create_notification(
        db=db,
        recipient_id=event.user_id,
        title="Event Approval Update",
        message=(
            f"Your event '{event.event_name}' status is now "
            f"{event.status.lower()}."
        ),
        related_module="EVENT",
        related_record_id=event.event_id,
    )

    db.commit()
    db.refresh(event)

    return event


# -------------------- MY TASKS APIs --------------------

@router.get("/my-tasks", response_model=list[EventResponse])
def get_my_event_tasks(
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    return (
        db.query(EventApproval)
        .filter(EventApproval.assigned_to == current_user.user_id)
        .order_by(EventApproval.created_at.desc())
        .all()
    )


@router.patch("/my-tasks/{event_id}/status", response_model=EventResponse)
def update_my_event_task(
    event_id: int,
    data: EventStatusUpdate,
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    event = (
        db.query(EventApproval)
        .filter(
            EventApproval.event_id == event_id,
            EventApproval.assigned_to == current_user.user_id,
        )
        .first()
    )

    if event is None:
        raise HTTPException(
            status_code=404,
            detail="Assigned task not found.",
        )

    new_status = data.status.upper()

    if event.status != "APPROVED" or new_status != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail="Only approved events can be marked completed.",
        )

    event.status = new_status
    event.remarks = data.remarks

    create_notification(
        db=db,
        recipient_id=event.user_id,
        title="Event Update",
        message=f"Your event '{event.event_name}' has been completed.",
        related_module="EVENT",
        related_record_id=event.event_id,
    )

    db.commit()
    db.refresh(event)

    return event
