from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.permissions import require_permission
from app.db.database import get_db
from app.models import (
    User,
    Room,
    RoomBooking,
    StaffRequest,
    MaintenanceComplaint,
    ResourceRequisition,
    EventApproval,
)
from app.services.notifications import create_notification

router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Management Dashboard"],
)


@router.get("/summary")
def get_dashboard_summary(
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    return {
        "total_users": db.query(User).count(),
        "total_rooms": db.query(Room).count(),

        "pending_bookings": db.query(RoomBooking).filter(
            RoomBooking.status == "PENDING"
        ).count(),

        "pending_staff_requests": db.query(StaffRequest).filter(
            StaffRequest.status == "PENDING"
        ).count(),

        "open_complaints": db.query(MaintenanceComplaint).filter(
            MaintenanceComplaint.status.in_(["OPEN", "IN_PROGRESS"])
        ).count(),

        "pending_requisitions": db.query(ResourceRequisition).filter(
            ResourceRequisition.status == "PENDING"
        ).count(),

        "pending_events": db.query(EventApproval).filter(
            EventApproval.status == "PENDING"
        ).count(),
    }