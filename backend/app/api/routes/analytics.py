import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.permissions import require_permission
from app.db.database import get_db
from app.models import Room, RoomBooking, User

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
    current_user: User = Depends(require_permission("USER_VIEW")),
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
    current_user: User = Depends(require_permission("USER_VIEW")),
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
