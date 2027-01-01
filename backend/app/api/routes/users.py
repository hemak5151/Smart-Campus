
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models import Role, User, UserRole
from app.api.permissions import require_permission
from app.schemas.user import (
    UserCreateRequest,
    UserUpdateRequest,
    UserRoleAssignRequest,
    UserListItem,
    UserListResponse,
    UserDetailResponse,
)
from app.services.security import hash_password


router = APIRouter(
    prefix="/api/v1/users",
    tags=["User Management"],
)


HOD_MANAGED_ROLE_CODES = {"FACULTY", "STAFF"}
ADMIN_ROLE_CODES = {"ADMIN", "ADMINISTRATOR"}


def get_active_role_codes(
    db: Session,
    user_id: int,
) -> set[str]:
    rows = (
        db.query(Role.role_code)
        .join(UserRole, UserRole.role_id == Role.role_id)
        .filter(
            UserRole.user_id == user_id,
            Role.is_active.is_(True),
        )
        .all()
    )

    return {role_code for (role_code,) in rows}


def is_admin(
    db: Session,
    user_id: int,
) -> bool:
    return bool(
        get_active_role_codes(db, user_id)
        .intersection(ADMIN_ROLE_CODES)
    )


def is_hod(
    db: Session,
    user_id: int,
) -> bool:
    return "HOD" in get_active_role_codes(db, user_id)


def is_hod_managed_user(
    db: Session,
    user: User,
) -> bool:
    if user.department_id is None:
        return False

    return (
        db.query(UserRole)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            UserRole.user_id == user.user_id,
            Role.is_active.is_(True),
            Role.role_code.in_(HOD_MANAGED_ROLE_CODES),
        )
        .first()
        is not None
    )


def enforce_user_access(
    db: Session,
    current_user: User,
    target_user: User,
) -> None:
    """
    Admins can manage users institution-wide.
    HODs can manage only Faculty and Staff in their own department.
    Other roles retain their existing permission-based behavior.
    """
    if is_admin(db, current_user.user_id):
        return

    if is_hod(db, current_user.user_id):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        if target_user.department_id != current_user.department_id:
            raise HTTPException(
                status_code=403,
                detail="You can manage users only within your department.",
            )

        if not is_hod_managed_user(db, target_user):
            raise HTTPException(
                status_code=403,
                detail="HODs can manage only Faculty and Staff accounts.",
            )


def get_hod_user_query(
    db: Session,
    department_id: int,
):
    return (
        db.query(User)
        .filter(
            User.department_id == department_id,
            User.user_id.in_(
                db.query(UserRole.user_id)
                .join(Role, Role.role_id == UserRole.role_id)
                .filter(
                    Role.is_active.is_(True),
                    Role.role_code.in_(HOD_MANAGED_ROLE_CODES),
                )
            ),
        )
    )


def validate_hod_creation(
    db: Session,
    current_user: User,
    department_id: int | None,
    roles: list[Role],
) -> int:
    if current_user.department_id is None:
        raise HTTPException(
            status_code=403,
            detail="Your HOD account is not assigned to a department.",
        )

    if (
        department_id is not None
        and department_id != current_user.department_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You can create users only in your own department.",
        )

    if not roles or any(
        role.role_code not in HOD_MANAGED_ROLE_CODES
        for role in roles
    ):
        raise HTTPException(
            status_code=403,
            detail="HODs can create only Faculty or Staff accounts.",
        )

    return current_user.department_id


@router.get("/", response_model=UserListResponse)
def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    if is_admin(db, current_user.user_id):
        query = db.query(User)

    elif is_hod(db, current_user.user_id):
        if current_user.department_id is None:
            raise HTTPException(
                status_code=403,
                detail="Your HOD account is not assigned to a department.",
            )

        query = get_hod_user_query(
            db,
            current_user.department_id,
        )

    else:
        raise HTTPException(
            status_code=403,
            detail="Only Admin and HOD users can view the user directory.",
        )

    total = query.count()

    users = (
        query
        .options(
            joinedload(User.user_roles).joinedload(UserRole.role)
        )
        .order_by(User.user_id)
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    user_items = []

    for user in users:
        active_roles = [
            user_role.role.role_name
            for user_role in user.user_roles
            if user_role.role and user_role.role.is_active
        ]

        user_items.append(
            UserListItem(
                user_id=user.user_id,
                full_name=user.full_name,
                email=user.email,
                employee_code=user.employee_code,
                designation=user.designation,
                department_id=user.department_id,
                account_status=user.account_status,
                roles=active_roles,
                created_at=user.created_at,
            )
        )

    return UserListResponse(
        total=total,
        page=page,
        page_size=page_size,
        users=user_items,
    )


@router.post("/", status_code=201)
def create_user(
    data: UserCreateRequest,
    current_user: User = Depends(require_permission("USER_CREATE")),
    db: Session = Depends(get_db),
):
    email = str(data.email).lower()

    existing_email = db.query(User).filter(
        User.email == email
    ).first()

    if existing_email:
        raise HTTPException(
            status_code=409,
            detail="A user with this email already exists.",
        )

    if data.employee_code:
        existing_code = db.query(User).filter(
            User.employee_code == data.employee_code
        ).first()

        if existing_code:
            raise HTTPException(
                status_code=409,
                detail="Employee code already exists.",
            )

    unique_role_ids = set(data.role_ids)

    roles = db.query(Role).filter(
        Role.role_id.in_(unique_role_ids),
        Role.is_active.is_(True),
    ).all()

    if len(roles) != len(unique_role_ids):
        raise HTTPException(
            status_code=400,
            detail="One or more role IDs are invalid or inactive.",
        )

    department_id = data.department_id

    if is_hod(db, current_user.user_id):
        department_id = validate_hod_creation(
            db,
            current_user,
            data.department_id,
            roles,
        )

    if department_id is not None:
        from app.models import Department

        department = db.query(Department).filter(
            Department.department_id == department_id,
            Department.is_active.is_(True),
        ).first()

        if department is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid or inactive department.",
            )

    new_user = User(
        full_name=data.full_name.strip(),
        email=email,
        password_hash=hash_password(data.password),
        employee_code=data.employee_code,
        designation=data.designation,
        department_id=department_id,
        account_status="ACTIVE",
        email_verified=False,
        failed_login_attempts=0,
    )

    try:
        db.add(new_user)
        db.flush()

        for role in roles:
            db.add(
                UserRole(
                    user_id=new_user.user_id,
                    role_id=role.role_id,
                )
            )

        db.commit()
        db.refresh(new_user)

        return {
            "message": "User created successfully.",
            "user_id": new_user.user_id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "account_status": new_user.account_status,
            "assigned_roles": [role.role_name for role in roles],
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="User creation failed.",
        )


@router.patch("/{user_id}")
def update_user(
    user_id: int,
    data: UserUpdateRequest,
    current_user: User = Depends(require_permission("USER_UPDATE")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    enforce_user_access(db, current_user, user)

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No update fields provided.",
        )

    if is_hod(db, current_user.user_id):
        if (
            "department_id" in updates
            and updates["department_id"] != current_user.department_id
        ):
            raise HTTPException(
                status_code=403,
                detail="HODs cannot move users to another department.",
            )

    if "email" in updates and updates["email"] is not None:
        email = str(updates["email"]).lower()

        duplicate = db.query(User).filter(
            User.email == email,
            User.user_id != user_id,
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Email already belongs to another user.",
            )

        updates["email"] = email

    if "employee_code" in updates and updates["employee_code"]:
        duplicate = db.query(User).filter(
            User.employee_code == updates["employee_code"],
            User.user_id != user_id,
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Employee code already belongs to another user.",
            )

    if "department_id" in updates and updates["department_id"] is not None:
        from app.models import Department

        department = db.query(Department).filter(
            Department.department_id == updates["department_id"],
            Department.is_active.is_(True),
        ).first()

        if department is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid or inactive department.",
            )

    try:
        for field, value in updates.items():
            if field == "full_name" and value is not None:
                value = value.strip()

            setattr(user, field, value)

        db.commit()
        db.refresh(user)

        return {
            "message": "User updated successfully.",
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "employee_code": user.employee_code,
            "designation": user.designation,
            "department_id": user.department_id,
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="User update failed.",
        )


@router.patch("/{user_id}/status")
def update_user_status(
    user_id: int,
    account_status: str = Query(..., pattern="^(ACTIVE|INACTIVE)$"),
    current_user: User = Depends(require_permission("USER_UPDATE")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    enforce_user_access(db, current_user, user)

    if user.user_id == current_user.user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own account status.",
        )

    target_admin_role = db.query(UserRole).join(
        Role, Role.role_id == UserRole.role_id
    ).filter(
        UserRole.user_id == user_id,
        Role.role_code == "ADMIN",
        Role.is_active.is_(True),
    ).first()

    if target_admin_role:
        if not is_admin(db, current_user.user_id):
            raise HTTPException(
                status_code=403,
                detail=(
                    "Only an Administrator can change another "
                    "Administrator's account status."
                ),
            )

        if (
            account_status == "INACTIVE"
            and user.account_status == "ACTIVE"
        ):
            admin_role_lock = db.query(Role).filter(
                Role.role_code == "ADMIN",
                Role.is_active.is_(True),
            ).with_for_update().first()

            if admin_role_lock is None:
                raise HTTPException(
                    status_code=500,
                    detail="Administrator role configuration is missing.",
                )

            active_admins = db.query(User).join(
                UserRole, UserRole.user_id == User.user_id
            ).join(
                Role, Role.role_id == UserRole.role_id
            ).filter(
                User.account_status == "ACTIVE",
                Role.role_code == "ADMIN",
                Role.is_active.is_(True),
            ).order_by(
                User.user_id
            ).with_for_update().all()

            if len(active_admins) <= 1:
                raise HTTPException(
                    status_code=400,
                    detail="Cannot deactivate the last active Administrator.",
                )

    user.account_status = account_status

    if account_status == "INACTIVE":
        user.locked_until = None
        user.failed_login_attempts = 0

    try:
        db.commit()

        return {
            "message": f"User account {account_status.lower()} successfully.",
            "user_id": user.user_id,
            "account_status": user.account_status,
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Account status update failed.",
        )


@router.post("/{user_id}/roles", status_code=201)
def assign_role(
    user_id: int,
    data: UserRoleAssignRequest,
    current_user: User = Depends(require_permission("USER_UPDATE")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    enforce_user_access(db, current_user, user)

    role = db.query(Role).filter(
        Role.role_id == data.role_id,
        Role.is_active.is_(True),
    ).first()

    if role is None:
        raise HTTPException(
            status_code=404,
            detail="Role not found or inactive.",
        )

    if is_hod(db, current_user.user_id):
        if role.role_code not in HOD_MANAGED_ROLE_CODES:
            raise HTTPException(
                status_code=403,
                detail="HODs can assign only Faculty or Staff roles.",
            )

    elif role.role_code in ("ADMIN", "HOD"):
        if not is_admin(db, current_user.user_id):
            raise HTTPException(
                status_code=403,
                detail=(
                    "Only an Administrator can assign "
                    "Administrator or HOD roles."
                ),
            )

    existing_assignment = db.query(UserRole).filter(
        UserRole.user_id == user_id,
        UserRole.role_id == data.role_id,
    ).first()

    if existing_assignment:
        raise HTTPException(
            status_code=409,
            detail="User already has this role.",
        )

    try:
        assignment = UserRole(
            user_id=user_id,
            role_id=data.role_id,
        )

        db.add(assignment)
        db.commit()

        return {
            "message": "Role assigned successfully.",
            "user_id": user_id,
            "role_id": role.role_id,
            "role_name": role.role_name,
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Role assignment failed.",
        )


@router.delete("/{user_id}/roles/{role_id}")
def remove_user_role(
    user_id: int,
    role_id: int,
    current_user: User = Depends(require_permission("USER_UPDATE")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    enforce_user_access(db, current_user, user)

    assignment = db.query(UserRole).filter(
        UserRole.user_id == user_id,
        UserRole.role_id == role_id,
    ).first()

    if assignment is None:
        raise HTTPException(
            status_code=404,
            detail="This role is not assigned to the user.",
        )

    role = db.query(Role).filter(
        Role.role_id == role_id
    ).first()

    if role is not None:
        if is_hod(db, current_user.user_id):
            if role.role_code not in HOD_MANAGED_ROLE_CODES:
                raise HTTPException(
                    status_code=403,
                    detail="HODs can remove only Faculty or Staff roles.",
                )

            remaining_managed_role = (
                db.query(UserRole)
                .join(Role, Role.role_id == UserRole.role_id)
                .filter(
                    UserRole.user_id == user_id,
                    UserRole.role_id != role_id,
                    Role.is_active.is_(True),
                    Role.role_code.in_(HOD_MANAGED_ROLE_CODES),
                )
                .first()
            )

            if remaining_managed_role is None:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "A HOD cannot remove the user's last "
                        "Faculty or Staff role."
                    ),
                )

        elif role.role_code in ("ADMIN", "HOD"):
            if not is_admin(db, current_user.user_id):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Only an Administrator can remove "
                        "Administrator or HOD roles."
                    ),
                )

            if role.role_code == "ADMIN" and user.account_status == "ACTIVE":
                admin_role_lock = db.query(Role).filter(
                    Role.role_code == "ADMIN",
                    Role.is_active.is_(True),
                ).with_for_update().first()

                if admin_role_lock is None:
                    raise HTTPException(
                        status_code=500,
                        detail="Administrator role configuration is missing.",
                    )

                active_admins = db.query(User).join(
                    UserRole, UserRole.user_id == User.user_id
                ).join(
                    Role, Role.role_id == UserRole.role_id
                ).filter(
                    User.account_status == "ACTIVE",
                    Role.role_code == "ADMIN",
                    Role.is_active.is_(True),
                ).order_by(
                    User.user_id
                ).with_for_update().all()

                if len(active_admins) <= 1:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Cannot remove the role of the last "
                            "active Administrator."
                        ),
                    )

    if (
        user_id == current_user.user_id
        and role is not None
        and role.role_code == "ADMIN"
    ):
        raise HTTPException(
            status_code=400,
            detail="You cannot remove your own Administrator role.",
        )

    try:
        db.delete(assignment)
        db.commit()

        return {
            "message": "Role removed successfully.",
            "user_id": user_id,
            "role_id": role_id,
            "role_name": role.role_name if role else None,
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Role removal failed.",
        )


@router.get("/{user_id}", response_model=UserDetailResponse)
def get_user_by_id(
    user_id: int,
    current_user: User = Depends(require_permission("USER_VIEW")),
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .options(
            joinedload(User.user_roles).joinedload(UserRole.role)
        )
        .filter(User.user_id == user_id)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    enforce_user_access(db, current_user, user)

    active_roles = [
        user_role.role.role_name
        for user_role in user.user_roles
        if user_role.role and user_role.role.is_active
    ]

    return UserDetailResponse(
        user_id=user.user_id,
        full_name=user.full_name,
        email=user.email,
        employee_code=user.employee_code,
        designation=user.designation,
        department_id=user.department_id,
        account_status=user.account_status,
        roles=active_roles,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )
