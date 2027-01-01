
import csv
import io

from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.permissions import require_permission
from app.db.database import get_db
from app.models import (
    Room,
    RoomBooking,
    User,
    Role,
    UserRole,
    StaffRequest,
    MaintenanceComplaint,
    ResourceRequisition,
    EventApproval,
)


router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Resource Utilization Analytics"],
)


# =========================================================
# ROLE AND DEPARTMENT ACCESS HELPERS
# =========================================================

def get_active_role_codes(db: Session, user_id: int) -> set[str]:
    role_codes = (
        db.query(Role.role_code)
        .join(UserRole, UserRole.role_id == Role.role_id)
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


def is_user_admin(db: Session, user_id: int) -> bool:
    role_codes = get_active_role_codes(db, user_id)

    return bool(
        role_codes.intersection({"ADMIN", "ADMINISTRATOR"})
    )


def is_user_hod(db: Session, user_id: int) -> bool:
    return "HOD" in get_active_role_codes(db, user_id)


def enforce_hod_department(current_user: User):
    if current_user.department_id is None:
        raise HTTPException(
            status_code=403,
            detail="Your HOD account is not assigned to a department.",
        )


def enforce_analytics_access(
    db: Session,
    current_user: User,
):
    """
    Only Admin and HOD users can access institutional analytics.

    Admin:
        Institution-wide access.

    HOD:
        Access restricted to their assigned department.

    Faculty / Staff / Other roles:
        Access denied.
    """

    if is_user_admin(db, current_user.user_id):
        return

    if is_user_hod(db, current_user.user_id):
        enforce_hod_department(current_user)
        return

    raise HTTPException(
        status_code=403,
        detail="Only Admin and HOD users can access institutional analytics.",
    )


def is_department_scoped_user(
    db: Session,
    current_user: User,
) -> bool:
    """
    Returns True for HOD users.

    Admin users are not department-scoped.
    """

    if is_user_admin(db, current_user.user_id):
        return False

    if is_user_hod(db, current_user.user_id):
        enforce_hod_department(current_user)
        return True

    return False


# =========================================================
# ROOM UTILIZATION
# =========================================================

def generate_room_utilization(
    db: Session,
    start_date: date,
    end_date: date,
    current_user: User,
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    enforce_analytics_access(db, current_user)

    # Rooms are shared campus resources.
    # Room details remain visible to Admin and HOD.
    rooms = (
        db.query(Room)
        .order_by(Room.room_id)
        .all()
    )

    booking_query = db.query(RoomBooking).filter(
        RoomBooking.booking_date >= start_date,
        RoomBooking.booking_date < end_date + timedelta(days=1),
    )

    # HOD sees booking statistics only for their department.
    # Admin sees institution-wide booking statistics.
    if is_department_scoped_user(db, current_user):
        booking_query = (
            booking_query
            .join(
                User,
                User.user_id == RoomBooking.user_id,
            )
            .filter(
                User.department_id == current_user.department_id,
            )
        )

    bookings = booking_query.all()

    booking_summary = {}

    for booking in bookings:
        if booking.room_id not in booking_summary:
            booking_summary[booking.room_id] = {
                "total_bookings": 0,
                "approved_bookings": 0,
                "hours_utilized": 0.0,
            }

        summary = booking_summary[booking.room_id]

        summary["total_bookings"] += 1

        if booking.status == "APPROVED":
            summary["approved_bookings"] += 1

            duration = booking.end_time - booking.start_time

            summary["hours_utilized"] += (
                duration.total_seconds() / 3600
            )

    report = []

    for room in rooms:
        summary = booking_summary.get(
            room.room_id,
            {
                "total_bookings": 0,
                "approved_bookings": 0,
                "hours_utilized": 0.0,
            },
        )

        report.append({
            "room_id": room.room_id,
            "room_number": room.room_number,
            "room_name": room.room_name,
            "room_type": room.room_type,
            "capacity": room.capacity,
            "total_bookings": summary["total_bookings"],
            "approved_bookings": summary["approved_bookings"],
            "hours_utilized": round(
                summary["hours_utilized"],
                2,
            ),
        })

    return report


@router.get("/room-utilization")
def get_room_utilization(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    report = generate_room_utilization(
        db,
        start_date,
        end_date,
        current_user,
    )

    return {
        "start_date": start_date,
        "end_date": end_date,
        "total_rooms": len(report),
        "total_bookings": sum(
            row["total_bookings"] for row in report
        ),
        "total_approved_bookings": sum(
            row["approved_bookings"] for row in report
        ),
        "total_hours_utilized": round(
            sum(row["hours_utilized"] for row in report),
            2,
        ),
        "rooms": report,
    }


@router.get("/room-utilization/export")
def export_room_utilization(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_EXPORT")
    ),
    db: Session = Depends(get_db),
):
    report = generate_room_utilization(
        db,
        start_date,
        end_date,
        current_user,
    )

    output = io.StringIO()

    writer = csv.DictWriter(
        output,
        fieldnames=[
            "room_id",
            "room_number",
            "room_name",
            "room_type",
            "capacity",
            "total_bookings",
            "approved_bookings",
            "hours_utilized",
        ],
    )

    writer.writeheader()
    writer.writerows(report)

    output.seek(0)

    filename = (
        f"room_utilization_{start_date}_{end_date}.csv"
    )

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            )
        },
    )


# =========================================================
# OPERATIONAL REPORT GENERATOR
# =========================================================

def generate_operational_report(
    db: Session,
    report_type: str,
    start_date: date,
    end_date: date,
    current_user: User,
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    # Enforce Admin / HOD access before retrieving records.
    enforce_analytics_access(db, current_user)

    start_datetime = datetime.combine(
        start_date,
        datetime.min.time(),
    )

    end_datetime = datetime.combine(
        end_date + timedelta(days=1),
        datetime.min.time(),
    )

    report_config = {
        "staff-requests": StaffRequest,
        "complaints": MaintenanceComplaint,
        "requisitions": ResourceRequisition,
        "events": EventApproval,
    }

    model = report_config.get(report_type)

    if model is None:
        raise HTTPException(
            status_code=404,
            detail="Invalid report type.",
        )

    records_query = db.query(model)

    # HOD: only records submitted by users in their department.
    # Admin: all institution-wide records.
    if is_department_scoped_user(db, current_user):
        records_query = (
            records_query
            .join(
                User,
                User.user_id == model.user_id,
            )
            .filter(
                User.department_id == current_user.department_id,
            )
        )

    records = (
        records_query
        .filter(
            model.created_at >= start_datetime,
            model.created_at < end_datetime,
        )
        .order_by(model.created_at.desc())
        .all()
    )

    # Collect requester and assigned-staff IDs.
    user_ids = set()

    for record in records:
        user_ids.add(record.user_id)

        if isinstance(record, MaintenanceComplaint):
            if record.assigned_to:
                user_ids.add(record.assigned_to)

    # Fetch names only for users associated with the
    # already department-filtered records.
    users = {}

    if user_ids:
        user_records = (
            db.query(User)
            .filter(User.user_id.in_(user_ids))
            .all()
        )

        users = {
            user.user_id: user.full_name
            for user in user_records
        }

    rows = []

    for record in records:
        requester = users.get(
            record.user_id,
            "Unknown",
        )

        if isinstance(record, StaffRequest):
            row = {
                "record_id": record.request_id,
                "requester": requester,
                "category": record.category,
                "subject": record.subject,
                "status": record.status,
                "created_at": record.created_at,
            }

        elif isinstance(record, MaintenanceComplaint):
            row = {
                "record_id": record.complaint_id,
                "requester": requester,
                "category": record.category,
                "subject": record.subject,
                "location": record.location,
                "assigned_staff": users.get(
                    record.assigned_to,
                    "Unassigned",
                ),
                "status": record.status,
                "created_at": record.created_at,
            }

        elif isinstance(record, ResourceRequisition):
            row = {
                "record_id": record.requisition_id,
                "requester": requester,
                "category": record.category,
                "item_name": record.item_name,
                "quantity": record.quantity,
                "estimated_cost": (
                    float(record.estimated_cost)
                    if record.estimated_cost is not None
                    else None
                ),
                "status": record.status,
                "created_at": record.created_at,
            }

        else:
            row = {
                "record_id": record.event_id,
                "requester": requester,
                "event_name": record.event_name,
                "event_type": record.event_type,
                "venue": record.venue,
                "start_datetime": record.start_datetime,
                "expected_attendees": record.expected_attendees,
                "status": record.status,
                "created_at": record.created_at,
            }

        rows.append(row)

    # Generate status summary from the filtered records only.
    status_summary = {}

    for row in rows:
        status = row["status"]

        status_summary[status] = (
            status_summary.get(status, 0) + 1
        )

    return {
        "report_type": report_type,
        "start_date": start_date,
        "end_date": end_date,
        "total_records": len(rows),
        "status_summary": status_summary,
        "records": rows,
    }


# =========================================================
# OPERATIONAL REPORT CSV EXPORT
# =========================================================

def export_operational_report(
    db: Session,
    report_type: str,
    start_date: date,
    end_date: date,
    current_user: User,
):
    # Uses the same access checks and department filtering
    # as the corresponding JSON report.
    report = generate_operational_report(
        db,
        report_type,
        start_date,
        end_date,
        current_user,
    )

    output = io.StringIO()

    if report["records"]:
        fieldnames = list(
            report["records"][0].keys()
        )
    else:
        fieldnames = [
            "record_id",
            "status",
            "created_at",
        ]

    writer = csv.DictWriter(
        output,
        fieldnames=fieldnames,
        extrasaction="ignore",
    )

    writer.writeheader()
    writer.writerows(report["records"])

    output.seek(0)

    filename = (
        f"{report_type}_{start_date}_{end_date}.csv"
    )

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            )
        },
    )


# =========================================================
# JSON REPORT ENDPOINTS
# Requires REPORT_VIEW permission
# =========================================================

@router.get("/staff-requests")
def get_staff_request_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db,
        "staff-requests",
        start_date,
        end_date,
        current_user,
    )


@router.get("/complaints")
def get_complaint_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db,
        "complaints",
        start_date,
        end_date,
        current_user,
    )


@router.get("/requisitions")
def get_requisition_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db,
        "requisitions",
        start_date,
        end_date,
        current_user,
    )


@router.get("/events")
def get_event_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db,
        "events",
        start_date,
        end_date,
        current_user,
    )


# =========================================================
# CSV EXPORT ENDPOINTS
# Requires REPORT_EXPORT permission
# =========================================================

@router.get("/staff-requests/export")
def export_staff_request_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_EXPORT")
    ),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db,
        "staff-requests",
        start_date,
        end_date,
        current_user,
    )


@router.get("/complaints/export")
def export_complaint_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_EXPORT")
    ),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db,
        "complaints",
        start_date,
        end_date,
        current_user,
    )


@router.get("/requisitions/export")
def export_requisition_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_EXPORT")
    ),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db,
        "requisitions",
        start_date,
        end_date,
        current_user,
    )


@router.get("/events/export")
def export_event_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(
        require_permission("REPORT_EXPORT")
    ),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db,
        "events",
        start_date,
        end_date,
        current_user,
    )
