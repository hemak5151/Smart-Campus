
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_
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


def get_booking_department(db: Session, booking: RoomBooking):
    submitter = db.query(User).filter(
        User.user_id == booking.user_id
    ).first()

    if not submitter:
        raise HTTPException(
            status_code=400,
            detail="The booking submitter could not be found.",
        )

    if submitter.department_id is None:
        raise HTTPException(
            status_code=400,
            detail="The booking submitter is not assigned to a department.",
        )

    return submitter.department_id


def enforce_hod_booking_access(
    db: Session,
    current_user: User,
    booking: RoomBooking,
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

    booking_department_id = get_booking_department(db, booking)

    if booking_department_id != current_user.department_id:
        raise HTTPException(
            status_code=403,
            detail="You can manage bookings only within your department.",
        )


def enforce_hod_conflict_access(
    db: Session,
    current_user: User,
    conflict: BookingConflict,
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

    related_booking_ids = [
        booking_id
        for booking_id in (
            conflict.booking_id,
            conflict.conflicting_booking_id,
        )
        if booking_id is not None
    ]

    if not related_booking_ids:
        raise HTTPException(
            status_code=403,
            detail="This conflict is not associated with a department booking.",
        )

    department_booking_exists = (
        db.query(RoomBooking)
        .join(User, RoomBooking.user_id == User.user_id)
        .filter(
            RoomBooking.booking_id.in_(related_booking_ids),
            User.department_id == current_user.department_id,
        )
        .first()
    )

    if not department_booking_exists:
        raise HTTPException(
            status_code=403,
            detail="You can manage conflicts only involving your department's bookings.",
        )


# -------------------- ROOM APIs --------------------

@router.post(
    "/rooms/",
    response_model=RoomResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_room(
    data: RoomCreate,
    current_user: User = Depends(require_permission("ROOM_CREATE")),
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
    # Rooms are shared institutional resources.
    # HODs can view the available rooms across the institution.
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

    # Always use the authenticated user.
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
            Role.role_code.in_(["ADMIN", "ADMINISTRATOR"]),
            Role.is_active == True,
            User.account_status == "ACTIVE",
        )
        .distinct()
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

    if is_user_admin(current_user):
        # Admin can view all institutional bookings.
        pass

    elif is_user_hod(current_user):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        query = (
            query
            .join(User, RoomBooking.user_id == User.user_id)
            .filter(
                User.department_id == current_user.department_id
            )
        )

    else:
        # Other users can view their own bookings.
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

    # HOD can act only on bookings submitted by their own department.
    enforce_hod_booking_access(db, current_user, booking)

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
    query = db.query(BookingConflict)

    if is_user_admin(current_user):
        pass

    elif is_user_hod(current_user):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        department_booking_ids = (
            db.query(RoomBooking.booking_id)
            .join(User, RoomBooking.user_id == User.user_id)
            .filter(
                User.department_id == current_user.department_id
            )
            .subquery()
        )

        query = query.filter(
            or_(
                BookingConflict.booking_id.in_(department_booking_ids),
                BookingConflict.conflicting_booking_id.in_(
                    department_booking_ids
                ),
            )
        )

    return query.order_by(
        BookingConflict.detected_at.desc()
    ).all()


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

    # HOD can resolve only conflicts involving their department.
    enforce_hod_conflict_access(db, current_user, conflict)

    conflict.resolution_status = data.resolution_status
    conflict.resolved_at = (
        datetime.now()
        if data.resolution_status == "RESOLVED"
        else None
    )

    db.commit()
    db.refresh(conflict)

    return conflict
