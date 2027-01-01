
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from pwdlib import PasswordHash

from app.core.config import settings


# Argon2 password hashing
password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """Convert a plain password into a secure Argon2 hash."""
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    """Verify a plain password against its stored hash."""
    return password_hasher.verify(password, hashed_password)


def create_access_token(
    subject: str,
    expires_delta: timedelta | None = None
) -> str:
    """Create a signed JWT access token."""

    if expires_delta is None:
        expires_delta = timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    now = datetime.now(timezone.utc)
    expire = now + expires_delta

    payload = {
        "sub": subject,
        "iat": now,
        "exp": expire,
        "type": "access",
    }

    return jwt.encode(
        payload,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )



def decode_access_token(token: str) -> dict | None:
    """Decode and validate an access token."""

    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )

        if payload.get("type") != "access":
            print("[JWT DEBUG] Rejected: token type is not access")
            return None

        if not payload.get("sub"):
            print("[JWT DEBUG] Rejected: subject is missing")
            return None

        print("[JWT DEBUG] Token decoded successfully")
        return payload

    except JWTError as exc:
        print(f"[JWT DEBUG] Decode failure: {type(exc).__name__}: {exc}")
        return None
