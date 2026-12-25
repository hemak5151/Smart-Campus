
import getpass
import sys
from pathlib import Path

# Allow imports from the backend project directory.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.database import SessionLocal
from app.models import User, Role, UserRole
from app.services.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        print("\n=== Smart Campus: Initial Administrator Setup ===\n")

        full_name = input("Administrator full name: ").strip()
        email = input("Administrator email: ").strip().lower()

        if not full_name:
            print("Error: Name cannot be empty.")
            return

        if not email or "@" not in email:
            print("Error: Enter a valid email address.")
            return

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("Error: An account with this email already exists.")
            return

        password = getpass.getpass("Create password (minimum 12 characters): ")
        confirm_password = getpass.getpass("Confirm password: ")

        if len(password) < 12:
            print("Error: Password must contain at least 12 characters.")
            return

        if password != confirm_password:
            print("Error: Passwords do not match.")
            return

        admin_role = db.query(Role).filter(
            Role.role_code == "ADMIN",
            Role.is_active == True
        ).first()

        if admin_role is None:
            print("Error: Active ADMIN role was not found.")
            return

        new_admin = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            account_status="ACTIVE",
            email_verified=False,
            failed_login_attempts=0,
        )

        db.add(new_admin)
        db.flush()

        admin_assignment = UserRole(
            user_id=new_admin.user_id,
            role_id=admin_role.role_id,
        )

        db.add(admin_assignment)
        db.commit()

        print("\nAdministrator account created successfully.")
        print(f"User ID: {new_admin.user_id}")
        print(f"Name: {new_admin.full_name}")
        print(f"Email: {new_admin.email}")
        print("Assigned role: ADMIN")

    except Exception as error:
        db.rollback()
        print(f"\nAdministrator creation failed: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
