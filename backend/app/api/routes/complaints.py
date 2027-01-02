
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.permissions import (
    require_permission,
    require_complaint_assignment_access,
    require_staff_access,
)
from app.db.database import get_db
from app.models import MaintenanceComplaint, User, UserRole, Role
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintResponse,
    ComplaintAssignment,
    ComplaintStatusUpdate,
)
from app.services.notifications import create_notification

router = APIRouter(
    prefix="/api/v1/complaints",
    tags=["Infrastructure Complaints"],
)

VALID_CATEGORIES = {
    "ELECTRICAL",
    "PLUMBING",
    "FURNITURE",
    "IT",
    "OTHER",
}


def is_user_admin(db: Session, user_id: int) -> bool:
    return (
        db.query(UserRole)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            UserRole.user_id == user_id,
            Role.role_code.in_(["ADMIN", "ADMINISTRATOR"]),
            Role.is_active.is_(True),
        )
        .first()
        is not None
    )


def is_user_hod(db: Session, user_id: int) -> bool:
    return (
        db.query(UserRole)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            UserRole.user_id == user_id,
            Role.role_code == "HOD",
            Role.is_active.is_(True),
        )
        .first()
        is not None
    )


def get_complaint_department(
    db: Session,
    complaint: MaintenanceComplaint,
) -> int:
    requester = db.query(User).filter(
        User.user_id == complaint.user_id
    ).first()

    if requester is None or requester.department_id is None:
        raise HTTPException(
            status_code=400,
            detail="The complaint submitter is not assigned to a department.",
        )

    return requester.department_id


def enforce_hod_complaint_access(
    db: Session,
    current_user: User,
    complaint: MaintenanceComplaint,
):
    # Admins have institution-wide access.
    if is_user_admin(db, current_user.user_id):
        return

    # Only HODs can manage department complaints.
    if not is_user_hod(db, current_user.user_id):
        raise HTTPException(
            status_code=403,
            detail="Only Admin or HOD users can manage complaints.",
        )

    if current_user.department_id is None:
        raise HTTPException(
            status_code=403,
            detail="Your HOD account is not assigned to a department.",
        )

    complaint_department_id = get_complaint_department(
        db,
        complaint,
    )

    if complaint_department_id != current_user.department_id:
        raise HTTPException(
            status_code=403,
            detail="You can only manage complaints from your own department.",
        )


@router.post("/", response_model=ComplaintResponse, status_code=201)
def create_complaint(
    data: ComplaintCreate,
    current_user: User = Depends(
        require_permission("COMPLAINT_CREATE")
    ),
    db: Session = Depends(get_db),
):
    category = data.category.upper()

    if category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail="Invalid complaint category.",
        )

    complaint = MaintenanceComplaint(
        user_id=current_user.user_id,
        category=category,
        subject=data.subject,
        description=data.description,
        location=data.location,
    )

    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    return complaint


@router.get("/", response_model=list[ComplaintResponse])
def get_my_complaints(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(MaintenanceComplaint)
        .filter(MaintenanceComplaint.user_id == current_user.user_id)
        .order_by(MaintenanceComplaint.created_at.desc())
        .all()
    )


@router.get("/all", response_model=list[ComplaintResponse])
def get_all_complaints(
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    query = db.query(MaintenanceComplaint)

    # Administrators can view complaints across all departments.
    if is_user_admin(db, current_user.user_id):
        return (
            query
            .order_by(MaintenanceComplaint.created_at.desc())
            .all()
        )

    # HODs can view complaints submitted by their own department.
    if is_user_hod(db, current_user.user_id):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        query = (
            query
            .join(
                User,
                MaintenanceComplaint.user_id == User.user_id,
            )
            .filter(
                User.department_id == current_user.department_id
            )
        )

    return (
        query
        .order_by(MaintenanceComplaint.created_at.desc())
        .all()
    )


@router.patch(
    "/{complaint_id}/assign",
    response_model=ComplaintResponse,
)
def assign_complaint(
    complaint_id: int,
    data: ComplaintAssignment,
    current_user: User = Depends(
        require_complaint_assignment_access()
    ),
    db: Session = Depends(get_db),
):
    complaint = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.complaint_id == complaint_id
    ).first()

    if complaint is None:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found.",
        )

    # Enforce HOD department boundaries.
    enforce_hod_complaint_access(
        db,
        current_user,
        complaint,
    )

    complaint_department_id = get_complaint_department(
        db,
        complaint,
    )

    staff = (
        db.query(User)
        .join(UserRole, UserRole.user_id == User.user_id)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            User.user_id == data.assigned_to,
            User.account_status == "ACTIVE",
            User.department_id == complaint_department_id,
            Role.role_code == "STAFF",
            Role.is_active.is_(True),
        )
        .first()
    )

    if staff is None:
        raise HTTPException(
            status_code=400,
            detail=(
                "The assigned user must be an active Staff member "
                "belonging to the complaint's department."
            ),
        )

    complaint.assigned_to = staff.user_id

    if complaint.status == "OPEN":
        complaint.status = "IN_PROGRESS"

    db.commit()
    db.refresh(complaint)

    return complaint


@router.patch(
    "/{complaint_id}/status",
    response_model=ComplaintResponse,
)
def update_complaint_status(
    complaint_id: int,
    data: ComplaintStatusUpdate,
    current_user: User = Depends(
        require_permission("COMPLAINT_RESOLVE")
    ),
    db: Session = Depends(get_db),
):
    complaint = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.complaint_id == complaint_id
    ).first()

    if complaint is None:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found.",
        )

    # Enforce HOD department boundaries before changing status.
    enforce_hod_complaint_access(
        db,
        current_user,
        complaint,
    )

    new_status = data.status.upper()

    allowed_transitions = {
        "OPEN": {"IN_PROGRESS"},
        "IN_PROGRESS": {"RESOLVED"},
        "RESOLVED": {"CLOSED"},
    }

    if new_status not in allowed_transitions.get(
        complaint.status, set()
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change complaint status from "
                f"{complaint.status} to {new_status}."
            ),
        )

    complaint.status = new_status
    complaint.remarks = data.remarks

    create_notification(
        db=db,
        recipient_id=complaint.user_id,
        title="Maintenance Complaint Update",
        message=(
            f"Your complaint '{complaint.subject}' status is now "
            f"{new_status.lower()}."
        ),
        related_module="COMPLAINT",
        related_record_id=complaint.complaint_id,
    )

    db.commit()
    db.refresh(complaint)

    return complaint


# -------------------- MY TASKS APIs --------------------

@router.get("/my-tasks", response_model=list[ComplaintResponse])
def get_my_tasks(
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    return (
        db.query(MaintenanceComplaint)
        .filter(
            MaintenanceComplaint.assigned_to == current_user.user_id
        )
        .order_by(MaintenanceComplaint.created_at.desc())
        .all()
    )


@router.patch(
    "/my-tasks/{complaint_id}/status",
    response_model=ComplaintResponse,
)
def update_my_task_status(
    complaint_id: int,
    data: ComplaintStatusUpdate,
    current_user: User = Depends(require_staff_access()),
    db: Session = Depends(get_db),
):
    complaint = db.query(MaintenanceComplaint).filter(
        MaintenanceComplaint.complaint_id == complaint_id,
        MaintenanceComplaint.assigned_to == current_user.user_id,
    ).first()

    if complaint is None:
        raise HTTPException(
            status_code=404,
            detail="Assigned task not found.",
        )

    new_status = data.status.upper()

    allowed_transitions = {
        "OPEN": {"IN_PROGRESS"},
        "IN_PROGRESS": {"RESOLVED"},
    }

    if new_status not in allowed_transitions.get(
        complaint.status, set()
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                f"Cannot change task status from "
                f"{complaint.status} to {new_status}."
            ),
        )

    complaint.status = new_status
    complaint.remarks = data.remarks

    create_notification(
        db=db,
        recipient_id=complaint.user_id,
        title="Maintenance Task Update",
        message=(
            f"Your complaint '{complaint.subject}' is now "
            f"{new_status.lower()}."
        ),
        related_module="COMPLAINT",
        related_record_id=complaint.complaint_id,
    )

    db.commit()
    db.refresh(complaint)

    return complaint
