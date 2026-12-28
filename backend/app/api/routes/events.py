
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
    return (
        db.query(EventApproval)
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
