
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.permissions import require_permission, require_staff_access
from app.db.database import get_db
from app.models import ResourceRequisition, User
from app.schemas.requisition import (
    RequisitionCreate,
    RequisitionResponse,
    RequisitionStatusUpdate,
)
from app.services.notifications import create_notification
from app.services.approval_workflows import (
    start_configured_approval,
    prevent_direct_approval_bypass,
)

router = APIRouter(
    prefix="/api/v1/requisitions",
    tags=["Purchase and Resource Requisitions"],
)

VALID_CATEGORIES = {
    "EQUIPMENT",
    "STATIONERY",
    "LABORATORY",
    "FURNITURE",
    "SOFTWARE",
    "OTHER",
}


@router.post("/", response_model=RequisitionResponse, status_code=201)
def create_requisition(
    data: RequisitionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = data.category.upper()

    if category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail="Invalid requisition category.",
        )

    requisition = ResourceRequisition(
        user_id=current_user.user_id,
        category=category,
        item_name=data.item_name,
        quantity=data.quantity,
        estimated_cost=data.estimated_cost,
        justification=data.justification,
    )

    db.add(requisition)
    db.flush()

    start_configured_approval(
        db=db,
        module_code="REQUISITION",
        subject_type="REQUISITION",
        subject_id=requisition.requisition_id,
        initiated_by=current_user.user_id,
    )

    db.commit()
    db.refresh(requisition)

    return requisition


@router.get("/", response_model=list[RequisitionResponse])
def get_my_requisitions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ResourceRequisition)
        .filter(ResourceRequisition.user_id == current_user.user_id)
        .order_by(ResourceRequisition.created_at.desc())
        .all()
    )


@router.get("/all", response_model=list[RequisitionResponse])
def get_all_requisitions(
    current_user: User = Depends(require_permission("PURCHASE_VIEW")),
    db: Session = Depends(get_db),
):
    return (
        db.query(ResourceRequisition)
        .order_by(ResourceRequisition.created_at.desc())
        .all()
    )


@router.patch(
    "/{requisition_id}/status",
    response_model=RequisitionResponse,
)
def update_requisition_status(
    requisition_id: int,
    data: RequisitionStatusUpdate,
    current_user: User = Depends(
        require_permission("PURCHASE_APPROVE")
    ),
    db: Session = Depends(get_db),
):
    requisition = db.query(ResourceRequisition).filter(
        ResourceRequisition.requisition_id == requisition_id
    ).first()

    if requisition is None:
        raise HTTPException(
            status_code=404,
            detail="Requisition not found.",
        )

    new_status = data.status.upper()

    if new_status in {"APPROVED", "REJECTED"}:
        prevent_direct_approval_bypass(
            db=db,
            subject_type="REQUISITION",
            subject_id=requisition.requisition_id,
        )

    allowed_transitions = {
        "PENDING": {"APPROVED", "REJECTED"},
    }

    if new_status not in allowed_transitions.get(
        requisition.status, set()
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change requisition status from "
                f"{requisition.status} to {new_status}."
            ),
        )

    requisition.status = new_status
    requisition.remarks = data.remarks
    requisition.reviewed_by = current_user.user_id

    create_notification(
        db=db,
        recipient_id=requisition.user_id,
        title="Resource Requisition Update",
        message=(
            f"Your requisition '{requisition.item_name}' status is now "
            f"{new_status.lower()}."
        ),
        related_module="REQUISITION",
        related_record_id=requisition.requisition_id,
    )

    db.commit()
    db.refresh(requisition)

    return requisition


# -------------------- MY TASKS APIs --------------------

@router.get("/my-tasks", response_model=list[RequisitionResponse])
def get_my_requisition_tasks(
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    return (
        db.query(ResourceRequisition)
        .filter(
            ResourceRequisition.assigned_to == current_user.user_id
        )
        .order_by(ResourceRequisition.created_at.desc())
        .all()
    )


@router.patch(
    "/my-tasks/{requisition_id}/status",
    response_model=RequisitionResponse,
)
def update_my_requisition_task(
    requisition_id: int,
    data: RequisitionStatusUpdate,
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    requisition = db.query(ResourceRequisition).filter(
        ResourceRequisition.requisition_id == requisition_id,
        ResourceRequisition.assigned_to == current_user.user_id,
    ).first()

    if requisition is None:
        raise HTTPException(
            status_code=404,
            detail="Assigned task not found.",
        )

    new_status = data.status.upper()

    if requisition.status != "APPROVED" or new_status != "COMPLETED":
        raise HTTPException(
            status_code=400,
            detail="Only approved requisitions can be marked completed.",
        )

    requisition.status = "COMPLETED"
    requisition.remarks = data.remarks

    create_notification(
        db=db,
        recipient_id=requisition.user_id,
        title="Requisition Update",
        message=(
            f"Your requisition '{requisition.item_name}' "
            f"has been completed."
        ),
        related_module="REQUISITION",
        related_record_id=requisition.requisition_id,
    )

    db.commit()
    db.refresh(requisition)

    return requisition
