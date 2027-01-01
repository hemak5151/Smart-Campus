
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
from app.services.notifications import create_notification

router = APIRouter(
    prefix="/api/v1/departments",
    tags=["Department Management"],
)


@router.get("/", response_model=DepartmentListResponse)
def list_departments(
    current_user: User = Depends(
        require_permission("DEPARTMENT_VIEW")
    ),
    db: Session = Depends(get_db),
):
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
    name = data.department_name.strip()
    code = data.department_code.strip().upper()

    existing = db.query(Department).filter(
        (Department.department_name == name)
        | (Department.department_code == code)
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists.",
        )

    department = Department(
        department_name=name,
        department_code=code,
        description=data.description,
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
            status_code=500,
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
    department = db.query(Department).filter(
        Department.department_id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=404,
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
            status_code=500,
            detail="Department status update failed.",
        )


@router.patch("/{department_id}", response_model=DepartmentResponse)
def update_department(
    department_id: int,
    data: DepartmentUpdateRequest,
    current_user: User = Depends(
        require_permission("DEPARTMENT_UPDATE")
    ),
    db: Session = Depends(get_db),
):
    department = db.query(Department).filter(
        Department.department_id == department_id
    ).first()

    if department is None:
        raise HTTPException(
            status_code=404,
            detail="Department not found.",
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No update fields provided.",
        )

    if updates.get("department_name") is not None:
        updates["department_name"] = updates["department_name"].strip()

    if updates.get("department_code") is not None:
        updates["department_code"] = updates["department_code"].strip().upper()

    if "department_name" in updates or "department_code" in updates:
        name = updates.get("department_name", department.department_name)
        code = updates.get("department_code", department.department_code)

        duplicate = db.query(Department).filter(
            Department.department_id != department_id,
            (Department.department_name == name)
            | (Department.department_code == code),
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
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
            status_code=500,
            detail="Department update failed.",
        )
@router.get("/admission-options")
def list_admission_department_options(
    db: Session = Depends(get_db),
):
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