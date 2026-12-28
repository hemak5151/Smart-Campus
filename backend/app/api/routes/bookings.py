
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    Building,
    Room,
    RoomBooking,
    BookingConflict,
    User,
    Role,
    UserRole,
)
from app.api.permissions import require_permission
from app.db.database import get_db

from app.schemas.booking import (
    RoomCreate,
    RoomResponse,
    BookingCreate,
    BookingResponse,
    BookingStatusUpdate,
    BookingConflictResponse,
    BookingConflictResolutionUpdate,
)

from app.services.notifications import create_notification


router = APIRouter(prefix="/api/v1", tags=["Room Booking"])


# -------------------- ROOM APIs --------------------

@router.post(
    "/rooms/",
    response_model=RoomResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_room(
    data: RoomCreate,
    current_user: User = Depends(require_permission("USER_CREATE")),
    db: Session = Depends(get_db),
):
    building = db.query(Building).filter(
        Building.building_id == data.building_id,
        Building.is_active == True,
    ).first()

    if not building:
        raise HTTPException(
            status_code=404,
            detail="Active building not found.",
        )

    valid_types = [
        "CLASSROOM",
        "LABORATORY",
        "SEMINAR_HALL",
        "AUDITORIUM",
        "MEETING_ROOM",
        "OTHER",
    ]

    if data.room_type.upper() not in valid_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid room type.",
        )

    room = Room(
        building_id=data.building_id,
        room_number=data.room_number,
        room_name=data.room_name,
        room_type=data.room_type.upper(),
        floor_number=data.floor_number,
        capacity=data.capacity,
        description=data.description,
    )

    db.add(room)

    try:
        db.commit()
        db.refresh(room)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A room with this number already exists in the building.",
        )

    return room


@router.get("/rooms/", response_model=list[RoomResponse])
def get_rooms(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission("BOOKING_VIEW")),
):
    return db.query(Room).order_by(Room.room_id).all()


# -------------------- BOOKING APIs --------------------

@router.post(
    "/bookings/",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_booking(
    data: BookingCreate,
    current_user: User = Depends(require_permission("BOOKING_CREATE")),
    db: Session = Depends(get_db),
):
    if data.end_time <= data.start_time:
        raise HTTPException(
            status_code=400,
            detail="End time must be later than start time.",
        )

    if (
        data.booking_date.date() != data.start_time.date()
        or data.booking_date.date() != data.end_time.date()
    ):
        raise HTTPException(
            status_code=400,
            detail="Booking date, start time, and end time must refer to the same date.",
        )

    # Lock the room row before checking existing bookings.
    # Concurrent booking requests for this room must wait until
    # the current transaction completes.
    room = (
        db.query(Room)
        .filter(Room.room_id == data.room_id)
        .with_for_update()
        .first()
    )

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Room not found.",
        )

    if (
        not room.is_available
        or not room.is_active
        or room.availability_status != "AVAILABLE"
    ):
        raise HTTPException(
            status_code=400,
            detail="This room is currently unavailable.",
        )

    # Always use the authenticated user instead of client-supplied user_id.
    user_id = current_user.user_id

    conflict = db.query(RoomBooking).filter(
        RoomBooking.room_id == data.room_id,
        func.date(RoomBooking.booking_date) == data.booking_date.date(),
        RoomBooking.status.in_(["PENDING", "APPROVED"]),
        RoomBooking.start_time < data.end_time,
        RoomBooking.end_time > data.start_time,
    ).first()

    if conflict:
        db.add(
            BookingConflict(
                booking_id=None,
                conflicting_booking_id=conflict.booking_id,
                resource_id=None,
                conflict_type="ROOM",
                conflict_description=(
                    f"Booking attempt by user {user_id} for room "
                    f"{data.room_id} on {data.booking_date.date()} "
                    f"from {data.start_time.time()} to {data.end_time.time()} "
                    f"conflicts with booking {conflict.booking_id}."
                ),
                resolution_status="UNRESOLVED",
            )
        )

        db.commit()

        raise HTTPException(
            status_code=409,
            detail=(
                "This room is already booked during the requested time. "
                "Conflict recorded."
            ),
        )

    booking = RoomBooking(
        room_id=data.room_id,
        user_id=user_id,
        booking_date=data.booking_date,
        start_time=data.start_time,
        end_time=data.end_time,
        purpose=data.purpose,
        status="PENDING",
    )

    db.add(booking)
    db.commit()
    db.refresh(booking)

    admin_users = (
        db.query(User)
        .join(UserRole, User.user_id == UserRole.user_id)
        .join(Role, UserRole.role_id == Role.role_id)
        .filter(
            Role.role_code == "ADMIN",
            Role.is_active == True,
            User.account_status == "ACTIVE",
        )
        .all()
    )

    for admin in admin_users:
        create_notification(
            db=db,
            recipient_id=admin.user_id,
            title="New Room Booking Request",
            message=(
                f"{current_user.full_name} submitted a booking request "
                f"for {room.room_name} on {data.booking_date.date()}."
            ),
            related_module="BOOKING",
            related_record_id=booking.booking_id,
        )

    db.commit()

    return booking


@router.get("/bookings/", response_model=list[BookingResponse])
def get_bookings(
    current_user: User = Depends(
        require_permission("BOOKING_VIEW")
    ),
    db: Session = Depends(get_db),
):
    query = db.query(RoomBooking)

    role_codes = {
        user_role.role.role_code
        for user_role in current_user.user_roles
        if user_role.role and user_role.role.is_active
    }

    if not role_codes.intersection({"ADMIN", "HOD"}):
        query = query.filter(
            RoomBooking.user_id == current_user.user_id
        )

    return query.order_by(
        RoomBooking.booking_id.desc()
    ).all()


@router.patch(
    "/bookings/{booking_id}/status",
    response_model=BookingResponse,
)
def update_booking_status(
    booking_id: int,
    data: BookingStatusUpdate,
    current_user: User = Depends(
        require_permission("BOOKING_APPROVE")
    ),
    db: Session = Depends(get_db),
):
    new_status = data.status.upper()

    if new_status not in ["APPROVED", "REJECTED"]:
        raise HTTPException(
            status_code=400,
            detail="Status must be APPROVED or REJECTED.",
        )

    # Read the room ID first so that the room can be locked before
    # locking or updating the booking itself.
    initial_booking = db.query(RoomBooking).filter(
        RoomBooking.booking_id == booking_id
    ).first()

    if not initial_booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found.",
        )

    room_id = initial_booking.room_id

    # Use the same room-first locking order as create_booking.
    room = (
        db.query(Room)
        .filter(Room.room_id == room_id)
        .with_for_update()
        .first()
    )

    if not room:
        raise HTTPException(
            status_code=404,
            detail="The room associated with this booking was not found.",
        )

    # Reload and lock the booking after acquiring the room lock.
    # This ensures a concurrent approval cannot update stale status.
    booking = (
        db.query(RoomBooking)
        .filter(RoomBooking.booking_id == booking_id)
        .with_for_update()
        .first()
    )

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found.",
        )

    if booking.status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="Only pending bookings can be updated.",
        )

    if new_status == "APPROVED":
        conflict = db.query(RoomBooking).filter(
            RoomBooking.room_id == booking.room_id,
            func.date(RoomBooking.booking_date) == booking.booking_date.date(),
            RoomBooking.booking_id != booking.booking_id,
            RoomBooking.status.in_(["PENDING", "APPROVED"]),
            RoomBooking.start_time < booking.end_time,
            RoomBooking.end_time > booking.start_time,
        ).first()

        if conflict:
            db.add(
                BookingConflict(
                    booking_id=booking.booking_id,
                    conflicting_booking_id=conflict.booking_id,
                    resource_id=None,
                    conflict_type="ROOM",
                    conflict_description=(
                        f"Booking {booking.booking_id} overlaps with booking "
                        f"{conflict.booking_id} for room {booking.room_id}."
                    ),
                    resolution_status="UNRESOLVED",
                )
            )

            db.commit()

            raise HTTPException(
                status_code=409,
                detail=(
                    "Cannot approve: another booking conflicts with this "
                    "time slot. Conflict recorded."
                ),
            )

    booking.status = new_status

    create_notification(
        db=db,
        recipient_id=booking.user_id,
        title="Room Booking Update",
        message=f"Your room booking status is now {booking.status.lower()}.",
        related_module="BOOKING",
        related_record_id=booking.booking_id,
    )

    db.commit()
    db.refresh(booking)

    return booking


# -------------------- BOOKING CONFLICT APIs --------------------

@router.get(
    "/booking-conflicts/",
    response_model=list[BookingConflictResponse],
)
def get_booking_conflicts(
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    return (
        db.query(BookingConflict)
        .order_by(BookingConflict.detected_at.desc())
        .all()
    )


@router.patch(
    "/booking-conflicts/{conflict_id}/resolution",
    response_model=BookingConflictResponse,
)
def update_booking_conflict_resolution(
    conflict_id: int,
    data: BookingConflictResolutionUpdate,
    current_user: User = Depends(
        require_permission("BOOKING_APPROVE")
    ),
    db: Session = Depends(get_db),
):
    conflict = db.query(BookingConflict).filter(
        BookingConflict.conflict_id == conflict_id
    ).first()

    if not conflict:
        raise HTTPException(
            status_code=404,
            detail="Booking conflict not found.",
        )

    conflict.resolution_status = data.resolution_status
    conflict.resolved_at = (
        datetime.now()
        if data.resolution_status == "RESOLVED"
        else None
    )

    db.commit()
    db.refresh(conflict)

    return conflict
