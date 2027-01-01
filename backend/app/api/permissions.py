
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models import (
    User,
    UserRole,
    Role,
    RolePermission,
    Permission,
)
from app.api.dependencies import get_current_user


def require_permission(permission_code: str):
    """
    Dependency that checks whether the current user
    has the requested permission through an active role.
    """

    def permission_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        permission_exists = (
            db.query(Permission.permission_id)
            .join(
                RolePermission,
                RolePermission.permission_id == Permission.permission_id,
            )
            .join(
                Role,
                Role.role_id == RolePermission.role_id,
            )
            .join(
                UserRole,
                UserRole.role_id == Role.role_id,
            )
            .filter(
                UserRole.user_id == current_user.user_id,
                Role.is_active.is_(True),
                Permission.permission_code == permission_code,
            )
            .first()
        )

        if permission_exists is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: {permission_code}",
            )

        return current_user

    return permission_checker


def require_complaint_assignment_access():
    """
    Allows only users with an active ADMIN or HOD role
    to assign maintenance complaints.
    """

    def permission_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        allowed_role_exists = (
            db.query(Role.role_id)
            .join(
                UserRole,
                UserRole.role_id == Role.role_id,
            )
            .filter(
                UserRole.user_id == current_user.user_id,
                Role.is_active.is_(True),
                Role.role_code.in_(["ADMIN", "ADMINISTRATOR", "HOD"]),
            )
            .first()
        )

        if allowed_role_exists is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only Admin and HOD can assign complaints.",
            )

        return current_user

    return permission_checker
def require_staff_access():
    """
    Allows only users with an active STAFF role
    to access maintenance tasks.
    """

    def permission_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ):
        staff_role_exists = (
            db.query(Role.role_id)
            .join(
                UserRole,
                UserRole.role_id == Role.role_id,
            )
            .filter(
                UserRole.user_id == current_user.user_id,
                Role.is_active.is_(True),
                Role.role_code == "STAFF",
            )
            .first()
        )

        if staff_role_exists is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only active Staff users can access maintenance tasks.",
            )

        return current_user

    return permission_checker