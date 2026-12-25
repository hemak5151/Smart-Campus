
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    String,
    Text,
    TIMESTAMP,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


# MySQL BIGINT UNSIGNED
UnsignedBigInt = BIGINT(unsigned=True)


class Department(Base):
    __tablename__ = "departments"

    department_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    department_name: Mapped[str] = mapped_column(
        String(150), unique=True, nullable=False
    )
    department_code: Mapped[str] = mapped_column(
        String(20), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )

    users = relationship("User", back_populates="department")


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    department_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("departments.department_id"),
        nullable=True,
    )
    employee_code: Mapped[str | None] = mapped_column(
        String(30), unique=True, nullable=True
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False
    )
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    password_hash: Mapped[str] = mapped_column(
        String(255), nullable=False
    )
    designation: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )
    account_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'ACTIVE'")
    )
    email_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("0")
    )
    last_login_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    failed_login_attempts: Mapped[int] = mapped_column(
        BigInteger, nullable=False, server_default=text("0")
    )
    locked_until: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )

    department = relationship("Department", back_populates="users")
    user_roles = relationship("UserRole", back_populates="user")


class Role(Base):
    __tablename__ = "roles"

    role_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    role_name: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )
    role_code: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user_roles = relationship("UserRole", back_populates="role")
    role_permissions = relationship(
        "RolePermission", back_populates="role"
    )


class Permission(Base):
    __tablename__ = "permissions"

    permission_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    permission_code: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False
    )
    module_name: Mapped[str] = mapped_column(
        String(80), nullable=False
    )
    description: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )

    role_permissions = relationship(
        "RolePermission", back_populates="permission"
    )


class UserRole(Base):
    __tablename__ = "user_roles"

    user_role_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    role_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("roles.role_id"),
        nullable=False,
    )
    assigned_at: Mapped[datetime] = mapped_column(
        TIMESTAMP, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    user = relationship("User", back_populates="user_roles")
    role = relationship("Role", back_populates="user_roles")


class RolePermission(Base):
    __tablename__ = "role_permissions"

    role_permission_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    role_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("roles.role_id"),
        nullable=False,
    )
    permission_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("permissions.permission_id"),
        nullable=False,
    )

    role = relationship("Role", back_populates="role_permissions")
    permission = relationship(
        "Permission", back_populates="role_permissions"
    )
