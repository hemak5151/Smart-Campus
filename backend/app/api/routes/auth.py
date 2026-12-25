from app.api.permissions import require_permission
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models import User, UserRole
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    CurrentUserResponse,
    RoleResponse,
)
from app.api.dependencies import get_current_user
from app.services.security import (
    verify_password,
    create_access_token,
)
from app.services.notifications import create_notification


router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])

MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):

    user = (
        db.query(User)
        .filter(User.email == data.email)
        .first()
    )

    invalid_credentials = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password",
    )

    if user is None:
        raise invalid_credentials

    now = datetime.utcnow()

    # Reject accounts currently locked.
    if user.locked_until and user.locked_until > now:
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Account temporarily locked. Try again later.",
        )

    # Clear an expired lockout.
    if user.locked_until and user.locked_until <= now:
        user.locked_until = None
        user.failed_login_attempts = 0

    if not verify_password(data.password, user.password_hash):
        user.failed_login_attempts += 1

        if user.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
            user.locked_until = now + timedelta(
                minutes=LOCKOUT_MINUTES
            )

        db.commit()

        if user.locked_until:
            raise HTTPException(
                status_code=status.HTTP_423_LOCKED,
                detail="Too many failed attempts. Account temporarily locked.",
            )

        raise invalid_credentials

    if user.account_status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is not active.",
        )

    # Successful login: reset failure tracking.
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now

    db.commit()

    token = create_access_token(str(user.user_id))

    return TokenResponse(access_token=token)


@router.get("/me", response_model=CurrentUserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
):

    roles = [
        RoleResponse(
            role_name=user_role.role.role_name,
            role_code=user_role.role.role_code,
        )
        for user_role in current_user.user_roles
        if user_role.role and user_role.role.is_active
    ]

    return CurrentUserResponse(
        user_id=current_user.user_id,
        full_name=current_user.full_name,
        email=current_user.email,
        account_status=current_user.account_status,
        department_id=current_user.department_id,
        roles=roles,
    )
@router.get("/users-access-test")
def test_user_permission(
    current_user: User = Depends(require_permission("USER_VIEW"))
):
    return {
        "message": "Permission granted",
        "user": current_user.full_name,
        "role": "ADMIN",
        "permission": "USER_VIEW"
    }