
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models import Department, User
from app.api.permissions import require_permission
from app.schemas.department import (
    DepartmentCreateRequest,
    DepartmentUpdateRequest,
    DepartmentResponse,
    DepartmentListResponse,
)

router = APIRouter(
    prefix="/api/v1/departments",
    tags=["Department Management"],
)


def ensure_admin_access(current_user: User):
    """
    Restrict department creation and modification
    to active Admin/Administrator users.
    """
    active_roles = [
        user_role.role
        for user_role in current_user.user_roles
        if user_role.role and user_role.role.is_active
    ]

    is_admin = any(
        role.role_code in {"ADMIN", "ADMINISTRATOR"}
        for role in active_roles
    )

    if not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can manage departments.",
        )


@router.get("/", response_model=DepartmentListResponse)
def list_departments(
    current_user: User = Depends(
        require_permission("DEPARTMENT_VIEW")
    ),
    db: Session = Depends(get_db),
):
    """
    List all departments.
    Accessible to users with DEPARTMENT_VIEW permission.
    """
    departments = (
        db.query(Department)
        .order_by(Department.department_id)
        .all()
    )

    return DepartmentListResponse(
        total=len(departments),
        departments=departments,
    )


@router.post("/", response_model=DepartmentResponse, status_code=201)
def create_department(
    data: DepartmentCreateRequest,
    current_user: User = Depends(
        require_permission("DEPARTMENT_CREATE")
    ),
    db: Session = Depends(get_db),
):
    """
    Create a department.
    Only Admin/Administrator can create departments.
    """
    ensure_admin_access(current_user)

    name = data.department_name.strip()
    code = data.department_code.strip().upper()

    existing = db.query(Department).filter(
        (Department.department_name == name)
        | (Department.department_code == code)
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department name or code already exists.",
        )

    department = Department(
        department_name=name,
        department_code=code,
        description=data.description,
        spending_limit=data.spending_limit,
        is_active=True,
    )

    try:
        db.add(department)
        db.commit()
        db.refresh(department)
        return department

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Department creation failed.",
        )


@router.patch("/{department_id}/status")
def update_department_status(
    department_id: int,
    is_active: bool,
    current_user: User = Depends(
        require_permission("DEPARTMENT_UPDATE")
    ),
    db: Session = Depends(get_db),
):
    """
    Activate or deactivate a department.
    Only Admin/Administrator can change department status.
    """
    ensure_admin_access(current_user)

    department = db.query(Department).filter(
        Department.department_id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    department.is_active = is_active

    try:
        db.commit()

        return {
            "message": "Department status updated successfully.",
            "department_id": department.department_id,
            "is_active": department.is_active,
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Department status update failed.",
        )


@router.patch(
    "/{department_id}",
    response_model=DepartmentResponse,
)
def update_department(
    department_id: int,
    data: DepartmentUpdateRequest,
    current_user: User = Depends(
        require_permission("DEPARTMENT_UPDATE")
    ),
    db: Session = Depends(get_db),
):
    """
    Update department details.
    Only Admin/Administrator can modify department information.
    """
    ensure_admin_access(current_user)

    department = db.query(Department).filter(
        Department.department_id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update fields provided.",
        )

    if updates.get("department_name") is not None:
        updates["department_name"] = updates["department_name"].strip()

    if updates.get("department_code") is not None:
        updates["department_code"] = (
            updates["department_code"].strip().upper()
        )

    if "department_name" in updates or "department_code" in updates:
        name = updates.get(
            "department_name",
            department.department_name,
        )
        code = updates.get(
            "department_code",
            department.department_code,
        )

        duplicate = db.query(Department).filter(
            Department.department_id != department_id,
            (
                (Department.department_name == name)
                | (Department.department_code == code)
            ),
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Department name or code already exists.",
            )

    try:
        for field, value in updates.items():
            setattr(department, field, value)

        db.commit()
        db.refresh(department)

        return department

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Department update failed.",
        )


@router.get("/admission-options")
def list_admission_department_options(
    db: Session = Depends(get_db),
):
    """
    Return active departments for the public admission workflow.
    """
    departments = (
        db.query(Department)
        .filter(Department.is_active.is_(True))
        .order_by(Department.department_name)
        .all()
    )

    return {
        "total": len(departments),
        "departments": [
            {
                "department_id": department.department_id,
                "department_name": department.department_name,
                "department_code": department.department_code,
            }
            for department in departments
        ],
    }
