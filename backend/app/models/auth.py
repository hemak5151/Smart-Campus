
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    TIMESTAMP,
    text,
    JSON,
    Numeric,
)
from sqlalchemy.dialects.mysql import BIGINT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base
from app.models.admission import AdmissionInquiry, AdmissionFollowUp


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
    spending_limit: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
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
        Integer, nullable=False, server_default=text("0")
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


class Building(Base):
    __tablename__ = "buildings"

    building_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    building_name: Mapped[str] = mapped_column(
        String(150), unique=True, nullable=False
    )
    building_code: Mapped[str] = mapped_column(
        String(30), unique=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    total_floors: Mapped[int | None] = mapped_column(Integer, nullable=True)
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

    rooms = relationship("Room", back_populates="building")


class Room(Base):
    __tablename__ = "rooms"

    room_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    building_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("buildings.building_id"),
        nullable=False,
    )
    room_number: Mapped[str] = mapped_column(String(30), nullable=False)
    room_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    room_type: Mapped[str] = mapped_column(String(30), nullable=False)
    floor_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    availability_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'AVAILABLE'")
    )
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
    is_available: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )

    building = relationship("Building", back_populates="rooms")
    bookings = relationship("RoomBooking", back_populates="room")


class RoomBooking(Base):
    __tablename__ = "room_bookings"

    booking_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    room_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("rooms.room_id"),
        nullable=False,
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    booking_date: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )
    start_time: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )
    end_time: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )
    purpose: Mapped[str] = mapped_column(
        String(255), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'")
    )

    room = relationship("Room", back_populates="bookings")
    user = relationship("User")


class BookingConflict(Base):
    __tablename__ = "booking_conflicts"

    conflict_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    booking_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("room_bookings.booking_id"),
        nullable=True,
    )
    conflicting_booking_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("room_bookings.booking_id"),
        nullable=True,
    )
    resource_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        nullable=True,
    )
    conflict_type: Mapped[str] = mapped_column(
        String(30), nullable=False
    )
    conflict_description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )
    resolution_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default=text("'UNRESOLVED'"),
    )
    detected_at: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    booking = relationship(
        "RoomBooking", foreign_keys=[booking_id]
    )
    conflicting_booking = relationship(
        "RoomBooking", foreign_keys=[conflicting_booking_id]
    )


class StaffRequest(Base):
    __tablename__ = "staff_requests"

    request_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    assigned_to: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    category: Mapped[str] = mapped_column(String(30), nullable=False)
    subject: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'")
    )
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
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

    user = relationship("User", foreign_keys=[user_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])
    assigned_user = relationship("User", foreign_keys=[assigned_to])


class MaintenanceComplaint(Base):
    __tablename__ = "maintenance_complaints"

    complaint_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=False,
    )
    assigned_to: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    category: Mapped[str] = mapped_column(String(30), nullable=False)
    subject: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'OPEN'")
    )
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP, nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )

    complainant = relationship("User", foreign_keys=[user_id])
    assigned_user = relationship("User", foreign_keys=[assigned_to])


class ResourceRequisition(Base):
    __tablename__ = "resource_requisitions"

    requisition_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=False
    )
    assigned_to: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    item_name: Mapped[str] = mapped_column(String(150), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    estimated_cost: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    justification: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'")
    )
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=True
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

    requester = relationship("User", foreign_keys=[user_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])
    assigned_user = relationship("User", foreign_keys=[assigned_to])


class EventApproval(Base):
    __tablename__ = "event_approvals"

    event_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    user_id: Mapped[int] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=False
    )
    assigned_to: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    event_name: Mapped[str] = mapped_column(String(150), nullable=False)
    event_type: Mapped[str] = mapped_column(String(40), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    venue: Mapped[str] = mapped_column(String(255), nullable=False)
    start_datetime: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )
    end_datetime: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )
    expected_attendees: Mapped[int] = mapped_column(
        Integer, nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'")
    )
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=True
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

    requester = relationship("User", foreign_keys=[user_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])
    assigned_user = relationship("User", foreign_keys=[assigned_to])


class Notification(Base):
    __tablename__ = "notifications"

    notification_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    recipient_id: Mapped[int] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=False
    )
    template_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, nullable=True
    )
    notification_title: Mapped[str] = mapped_column(
        String(255), nullable=False
    )
    message: Mapped[str] = mapped_column(Text, nullable=False)
    channel: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'IN_APP'")
    )
    delivery_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'")
    )
    related_module: Mapped[str | None] = mapped_column(
        String(80), nullable=True
    )
    related_record_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, nullable=True
    )
    scheduled_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    sent_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    read_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    recipient = relationship("User", foreign_keys=[recipient_id])


class ApprovalWorkflow(Base):
    __tablename__ = "approval_workflows"

    workflow_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    workflow_name: Mapped[str] = mapped_column(String(150), nullable=False)
    module_code: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    created_by: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=True
    )
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )


class ApprovalStep(Base):
    __tablename__ = "approval_steps"

    step_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    workflow_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("approval_workflows.workflow_id"),
        nullable=False,
    )
    step_order: Mapped[int] = mapped_column(Integer, nullable=False)
    step_name: Mapped[str] = mapped_column(String(150), nullable=False)
    approver_role_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("roles.role_id"), nullable=True
    )
    approver_user_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=True
    )
    department_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("departments.department_id"), nullable=True
    )
    is_mandatory: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )


class ApprovalInstance(Base):
    __tablename__ = "approval_instances"

    instance_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    workflow_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("approval_workflows.workflow_id"),
        nullable=False,
    )
    subject_type: Mapped[str] = mapped_column(String(50), nullable=False)
    subject_id: Mapped[int] = mapped_column(UnsignedBigInt, nullable=False)
    current_step_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt, ForeignKey("approval_steps.step_id"), nullable=True
    )
    initiated_by: Mapped[int] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=False
    )
    approval_status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'IN_PROGRESS'")
    )
    started_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )


class ApprovalAction(Base):
    __tablename__ = "approval_actions"

    action_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    instance_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("approval_instances.instance_id"),
        nullable=False,
    )
    step_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("approval_steps.step_id"),
        nullable=False,
    )
    acted_by: Mapped[int] = mapped_column(
        UnsignedBigInt, ForeignKey("users.user_id"), nullable=False
    )
    action_type: Mapped[str] = mapped_column(String(20), nullable=False)
    comments: Mapped[str | None] = mapped_column(Text, nullable=True)
    action_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )


class RequestCategory(Base):
    __tablename__ = "request_categories"

    category_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    category_name: Mapped[str] = mapped_column(
        String(120), unique=True, nullable=False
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


class AssignmentRule(Base):
    __tablename__ = "assignment_rules"

    rule_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    rule_name: Mapped[str] = mapped_column(String(150), nullable=False)
    module_code: Mapped[str] = mapped_column(String(80), nullable=False)

    request_category_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("request_categories.category_id"),
        nullable=True,
    )
    department_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("departments.department_id"),
        nullable=True,
    )
    assign_to_role_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("roles.role_id"),
        nullable=True,
    )
    assign_to_user_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )

    priority: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1")
    )
    conditions: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    created_by: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )


class EscalationRule(Base):
    __tablename__ = "escalation_rules"

    escalation_rule_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    rule_name: Mapped[str] = mapped_column(String(150), nullable=False)
    module_code: Mapped[str] = mapped_column(String(80), nullable=False)
    threshold_minutes: Mapped[int] = mapped_column(
        Integer, nullable=False
    )
    escalation_level: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("1")
    )
    notify_role_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("roles.role_id"),
        nullable=True,
    )
    notify_user_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    escalation_action: Mapped[str] = mapped_column(
        String(30), nullable=False, server_default=text("'NOTIFY'")
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("1")
    )
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP,
        nullable=True,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP"),
    )


class EscalationHistory(Base):
    __tablename__ = "escalation_history"

    escalation_id: Mapped[int] = mapped_column(
        UnsignedBigInt, primary_key=True, autoincrement=True
    )
    escalation_rule_id: Mapped[int] = mapped_column(
        UnsignedBigInt,
        ForeignKey("escalation_rules.escalation_rule_id"),
        nullable=False,
    )
    module_code: Mapped[str] = mapped_column(String(80), nullable=False)
    record_id: Mapped[int] = mapped_column(UnsignedBigInt, nullable=False)

    previous_assignee_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    new_assignee_id: Mapped[int | None] = mapped_column(
        UnsignedBigInt,
        ForeignKey("users.user_id"),
        nullable=True,
    )
    escalation_level: Mapped[int] = mapped_column(
        Integer, nullable=False
    )
    escalation_reason: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )
    escalated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, nullable=True, server_default=text("CURRENT_TIMESTAMP")
    )
