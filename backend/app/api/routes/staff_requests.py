from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.permissions import require_permission, require_staff_access
from app.db.database import get_db
from app.models import StaffRequest, User
from app.schemas.staff_request import (
    StaffRequestCreate,
    StaffRequestResponse,
    StaffRequestStatusUpdate,
)

from app.services.notifications import create_notification
from app.services.approval_workflows import start_configured_approval, prevent_direct_approval_bypass
router = APIRouter(
    prefix="/api/v1/requests",
    tags=["Faculty and Staff Requests"],
)

VALID_CATEGORIES = {
    "LEAVE",
    "RESOURCE",
    "ADMINISTRATIVE",
    "IT_SUPPORT",
    "OTHER",
}


@router.post("/", response_model=StaffRequestResponse, status_code=201)
def create_request(
    data: StaffRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = data.category.upper()

    if category not in VALID_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid request category.")

    request = StaffRequest(
        user_id=current_user.user_id,
        category=category,
        subject=data.subject,
        description=data.description,
    )

    db.add(request)
    db.flush()
    start_configured_approval(
        db=db,
        module_code="STAFF_REQUEST",
        subject_type="STAFF_REQUEST",
        subject_id=request.request_id,
        initiated_by=current_user.user_id,
    )
    db.commit()
    db.refresh(request)
    return request


@router.get("/", response_model=list[StaffRequestResponse])
def get_my_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(StaffRequest)
        .filter(StaffRequest.user_id == current_user.user_id)
        .order_by(StaffRequest.created_at.desc())
        .all()
    )


@router.get("/all", response_model=list[StaffRequestResponse])
def get_all_requests(
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    return (
        db.query(StaffRequest)
        .order_by(StaffRequest.created_at.desc())
        .all()
    )


@router.patch("/{request_id}/status", response_model=StaffRequestResponse)
def update_request_status(
    request_id: int,
    data: StaffRequestStatusUpdate,
    current_user: User = Depends(require_permission("USER_UPDATE")),
    db: Session = Depends(get_db),
):
    request = db.query(StaffRequest).filter(
        StaffRequest.request_id == request_id
    ).first()

    if request is None:
        raise HTTPException(status_code=404, detail="Request not found.")

    new_status = data.status.upper()
    if new_status in {"APPROVED", "REJECTED"}:
        prevent_direct_approval_bypass(
            db=db,
            subject_type="STAFF_REQUEST",
            subject_id=request.request_id,
        )

    if request.status == "PENDING":
        if new_status not in {"APPROVED", "REJECTED"}:
            raise HTTPException(
                status_code=400,
                detail="Pending requests can only be approved or rejected.",
            )
    elif request.status == "APPROVED":
        if new_status != "COMPLETED":
            raise HTTPException(
                status_code=400,
                detail="Approved requests can only be marked as completed.",
            )
    else:
        raise HTTPException(
            status_code=400,
            detail="This request has already been finalized.",
        )

    request.status = new_status
    request.remarks = data.remarks
    request.reviewed_by = current_user.user_id
    create_notification(
    	db=db,
    	recipient_id=request.user_id,
    	title="Staff Request Update",
    	message=f"Your request '{request.subject}' has been 		{new_status.lower()}.",
    	related_module="STAFF_REQUEST",
    	related_record_id=request.request_id,
)

    db.commit()
    db.refresh(request)
    return request
# -------------------- MY TASKS APIs --------------------

@router.get("/my-tasks", response_model=list[StaffRequestResponse])
def get_my_staff_request_tasks(
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    return (
        db.query(StaffRequest)
        .filter(StaffRequest.assigned_to == current_user.user_id)
        .order_by(StaffRequest.created_at.desc())
        .all()
    )


@router.patch("/my-tasks/{request_id}/status",
              response_model=StaffRequestResponse)
def update_my_staff_request_task(
    request_id: int,
    data: StaffRequestStatusUpdate,
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    request = db.query(StaffRequest).filter(
        StaffRequest.request_id == request_id,
        StaffRequest.assigned_to == current_user.user_id,
    ).first()

    if request is None:
        raise HTTPException(status_code=404, detail="Assigned task not found.")

    new_status = data.status.upper()

    if request.status != "APPROVED" or new_status != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail="Only approved staff requests can be marked completed.",
        )

    request.status = "COMPLETED"
    request.remarks = data.remarks

    create_notification(
        db=db,
        recipient_id=request.user_id,
        title="Staff Request Update",
        message=f"Your request '{request.subject}' has been completed.",
        related_module="STAFF_REQUEST",
        related_record_id=request.request_id,
    )

    db.commit()
    db.refresh(request)
    return request
