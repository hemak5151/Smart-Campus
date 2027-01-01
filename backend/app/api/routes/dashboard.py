
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models import (
    User,
    UserRole,
    Role,
    Room,
    RoomBooking,
    StaffRequest,
    MaintenanceComplaint,
    ResourceRequisition,
    EventApproval,
)

router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Management Dashboard"],
)


def get_active_role_codes(
    db: Session,
    user_id: int,
) -> set[str]:
    role_codes = (
        db.query(Role.role_code)
        .join(
            UserRole,
            UserRole.role_id == Role.role_id,
        )
        .filter(
            UserRole.user_id == user_id,
            Role.is_active.is_(True),
        )
        .all()
    )

    return {
        role_code
        for (role_code,) in role_codes
    }


def get_department_scoped_count(
    db: Session,
    model,
    department_id: int,
    status_filter=None,
) -> int:
    query = (
        db.query(model)
        .join(
            User,
            User.user_id == model.user_id,
        )
        .filter(
            User.department_id == department_id,
        )
    )

    if status_filter is not None:
        query = query.filter(status_filter)

    return query.count()


@router.get("/summary")
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    role_codes = get_active_role_codes(
        db,
        current_user.user_id,
    )

    is_admin = bool(
        role_codes.intersection(
            {"ADMIN", "ADMINISTRATOR"}
        )
    )

    is_hod = "HOD" in role_codes

    summary = {
        "total_rooms": db.query(Room).count(),
    }

    # -----------------------------------------------------
    # ADMIN: Institution-wide dashboard
    # -----------------------------------------------------

    if is_admin:
        summary.update({
            "pending_bookings": db.query(
                RoomBooking
            ).filter(
                RoomBooking.status == "PENDING"
            ).count(),

            "total_users": db.query(User).count(),

            "pending_staff_requests": db.query(
                StaffRequest
            ).filter(
                StaffRequest.status == "PENDING"
            ).count(),

            "open_complaints": db.query(
                MaintenanceComplaint
            ).filter(
                MaintenanceComplaint.status.in_(
                    ["OPEN", "IN_PROGRESS"]
                )
            ).count(),

            "pending_requisitions": db.query(
                ResourceRequisition
            ).filter(
                ResourceRequisition.status == "PENDING"
            ).count(),

            "pending_events": db.query(
                EventApproval
            ).filter(
                EventApproval.status == "PENDING"
            ).count(),
        })

        return summary

    # -----------------------------------------------------
    # HOD: Department-specific dashboard
    # -----------------------------------------------------

    if is_hod:
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail=(
                    "Your HOD account is not assigned "
                    "to a department."
                ),
            )

        department_id = current_user.department_id

        summary.update({
            "total_users": db.query(User).filter(
                User.department_id == department_id
            ).count(),

            "pending_bookings": (
                db.query(RoomBooking)
                .join(
                    User,
                    User.user_id == RoomBooking.user_id,
                )
                .filter(
                    User.department_id == department_id,
                    RoomBooking.status == "PENDING",
                )
                .count()
            ),

            "pending_staff_requests": (
                get_department_scoped_count(
                    db,
                    StaffRequest,
                    department_id,
                    StaffRequest.status == "PENDING",
                )
            ),

            "open_complaints": (
                get_department_scoped_count(
                    db,
                    MaintenanceComplaint,
                    department_id,
                    MaintenanceComplaint.status.in_(
                        ["OPEN", "IN_PROGRESS"]
                    ),
                )
            ),

            "pending_requisitions": (
                get_department_scoped_count(
                    db,
                    ResourceRequisition,
                    department_id,
                    ResourceRequisition.status == "PENDING",
                )
            ),

            "pending_events": (
                get_department_scoped_count(
                    db,
                    EventApproval,
                    department_id,
                    EventApproval.status == "PENDING",
                )
            ),
        })

        return summary

    # -----------------------------------------------------
    # FACULTY / STAFF: Existing basic dashboard
    # -----------------------------------------------------

    summary.update({
        "pending_bookings": db.query(
            RoomBooking
        ).filter(
            RoomBooking.status == "PENDING",
            RoomBooking.user_id == current_user.user_id,
        ).count(),
    })

    return summary
