
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session, joinedload

from app.db.database import get_db
from app.models import User, UserRole, Role
from app.services.security import decode_access_token


bearer_scheme = HTTPBearer(auto_error=False)



def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:

    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        print("[AUTH DEBUG] REJECTED: No Bearer credentials received")
        raise unauthorized

    print("[AUTH DEBUG] Bearer credentials received")

    payload = decode_access_token(credentials.credentials)

    if payload is None:
        print("[AUTH DEBUG] REJECTED: JWT decoding failed")
        raise unauthorized

    print("[AUTH DEBUG] JWT decoded successfully")
    print("[AUTH DEBUG] Token subject:", repr(payload.get("sub")))
    print("[AUTH DEBUG] Token type:", repr(payload.get("type")))

    try:
        user_id = int(payload["sub"])
        if user_id <= 0:
            raise ValueError
    except (ValueError, TypeError, KeyError):
        print("[AUTH DEBUG] REJECTED: Invalid token subject")
        raise unauthorized

    print("[AUTH DEBUG] Looking up user ID:", user_id)

    user = (
        db.query(User)
        .options(
            joinedload(User.user_roles).joinedload(UserRole.role)
        )
        .filter(User.user_id == user_id)
        .first()
    )

    if user is None:
        print("[AUTH DEBUG] REJECTED: User ID does not exist:", user_id)
        raise unauthorized

    print("[AUTH DEBUG] User found:", user.user_id)
    print("[AUTH DEBUG] Account status:", repr(user.account_status))

    if user.account_status != "ACTIVE":
        print("[AUTH DEBUG] REJECTED: Account is not ACTIVE")
        raise unauthorized

    print("[AUTH DEBUG] AUTHENTICATION SUCCESS")
    return user
