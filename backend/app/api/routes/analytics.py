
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
    StaffRequest,
    MaintenanceComplaint,
    ResourceRequisition,
    EventApproval,
)

router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Resource Utilization Analytics"],
)


def generate_room_utilization(db: Session, start_date: date, end_date: date):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    rooms = db.query(Room).order_by(Room.room_id).all()

    bookings = db.query(RoomBooking).filter(
        RoomBooking.booking_date >= start_date,
        RoomBooking.booking_date < end_date.fromordinal(end_date.toordinal() + 1),
    ).all()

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
            summary["hours_utilized"] += duration.total_seconds() / 3600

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
            "hours_utilized": round(summary["hours_utilized"], 2),
        })

    return report


@router.get("/room-utilization")
def get_room_utilization(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_VIEW")),
    db: Session = Depends(get_db),
):
    report = generate_room_utilization(db, start_date, end_date)

    return {
        "start_date": start_date,
        "end_date": end_date,
        "total_rooms": len(report),
        "total_bookings": sum(row["total_bookings"] for row in report),
        "total_approved_bookings": sum(
            row["approved_bookings"] for row in report
        ),
        "total_hours_utilized": round(
            sum(row["hours_utilized"] for row in report), 2
        ),
        "rooms": report,
    }


@router.get("/room-utilization/export")
def export_room_utilization(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_EXPORT")),
    db: Session = Depends(get_db),
):
    report = generate_room_utilization(db, start_date, end_date)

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

    filename = f"room_utilization_{start_date}_{end_date}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        },
    )


# =========================================================
# OPERATIONAL REPORTS
# =========================================================

def generate_operational_report(
    db: Session,
    report_type: str,
    start_date: date,
    end_date: date,
):
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be after end date.",
        )

    start_datetime = datetime.combine(start_date, datetime.min.time())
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

    records = (
        db.query(model)
        .filter(
            model.created_at >= start_datetime,
            model.created_at < end_datetime,
        )
        .order_by(model.created_at.desc())
        .all()
    )

    user_ids = set()

    for record in records:
        user_ids.add(record.user_id)

        if isinstance(record, MaintenanceComplaint):
            if record.assigned_to:
                user_ids.add(record.assigned_to)

    users = {}

    if user_ids:
        user_records = db.query(User).filter(
            User.user_id.in_(user_ids)
        ).all()

        users = {
            user.user_id: user.full_name
            for user in user_records
        }

    rows = []

    for record in records:
        requester = users.get(record.user_id, "Unknown")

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
                    record.assigned_to, "Unassigned"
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

    status_summary = {}

    for row in rows:
        status = row["status"]
        status_summary[status] = status_summary.get(status, 0) + 1

    return {
        "report_type": report_type,
        "start_date": start_date,
        "end_date": end_date,
        "total_records": len(rows),
        "status_summary": status_summary,
        "records": rows,
    }


def export_operational_report(
    db: Session,
    report_type: str,
    start_date: date,
    end_date: date,
):
    report = generate_operational_report(
        db, report_type, start_date, end_date
    )

    output = io.StringIO()

    if report["records"]:
        fieldnames = list(report["records"][0].keys())
    else:
        fieldnames = ["record_id", "status", "created_at"]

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
            "Content-Disposition": f'attachment; filename="{filename}"'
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
    current_user: User = Depends(require_permission("REPORT_VIEW")),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db, "staff-requests", start_date, end_date
    )


@router.get("/complaints")
def get_complaint_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_VIEW")),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db, "complaints", start_date, end_date
    )


@router.get("/requisitions")
def get_requisition_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_VIEW")),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db, "requisitions", start_date, end_date
    )


@router.get("/events")
def get_event_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_VIEW")),
    db: Session = Depends(get_db),
):
    return generate_operational_report(
        db, "events", start_date, end_date
    )


# =========================================================
# CSV EXPORT ENDPOINTS
# Requires REPORT_EXPORT permission
# =========================================================

@router.get("/staff-requests/export")
def export_staff_request_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_EXPORT")),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db, "staff-requests", start_date, end_date
    )


@router.get("/complaints/export")
def export_complaint_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_EXPORT")),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db, "complaints", start_date, end_date
    )


@router.get("/requisitions/export")
def export_requisition_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_EXPORT")),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db, "requisitions", start_date, end_date
    )


@router.get("/events/export")
def export_event_report(
    start_date: date,
    end_date: date,
    current_user: User = Depends(require_permission("REPORT_EXPORT")),
    db: Session = Depends(get_db),
):
    return export_operational_report(
        db, "events", start_date, end_date
    )
