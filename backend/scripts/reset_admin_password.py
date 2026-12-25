
from sqlalchemy import text

from app.db.database import SessionLocal
from app.services.security import hash_password


email = "hemakumar5151@gmail.com"
new_password = input("Enter your new password: ")

if len(new_password) < 12:
    raise ValueError("Password must contain at least 12 characters.")

db = SessionLocal()

try:
    result = db.execute(
        text("""
            UPDATE users
            SET password_hash = :password,
                failed_login_attempts = 0,
                locked_until = NULL
            WHERE email = :email
        """),
        {
            "password": hash_password(new_password),
            "email": email,
        },
    )

    if result.rowcount != 1:
        raise ValueError("Expected exactly one Administrator account.")

    db.commit()
    print("Password updated successfully.")
    print("Failed login attempts reset.")
    print("Temporary account lock cleared.")

except Exception:
    db.rollback()
    raise

finally:
    db.close()
