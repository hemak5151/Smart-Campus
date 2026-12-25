
import sys
from pathlib import Path
import getpass

# Add backend root directory to Python import path.
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.db.database import SessionLocal
from app.models import User
from app.services.security import hash_password


def main():
    db = SessionLocal()

    try:
        email = input("Administrator email: ").strip().lower()

        user = db.query(User).filter(User.email == email).first()

        if not user:
            print("Administrator account not found.")
            return

        password = getpass.getpass("Enter new password: ")
        confirm = getpass.getpass("Confirm new password: ")

        if len(password) < 12:
            print("Password must contain at least 12 characters.")
            return

        if password != confirm:
            print("Passwords do not match.")
            return

        user.password_hash = hash_password(password)
        user.failed_login_attempts = 0
        user.locked_until = None

        db.commit()

        print("Administrator password updated successfully.")

    except Exception as error:
        db.rollback()
        print("Password update failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    main()
