import uuid
from datetime import datetime

from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.mysql import BIGINT

from app.db.database import Base


class AdmissionInquiry(Base):
    __tablename__ = "admission_inquiries"

    inquiry_id = Column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )

    tracking_code = Column(
        String(36),
        unique=True,
        nullable=False,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )

    student_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(20), nullable=False)
    program = Column(String(150), nullable=False)
    qualification = Column(String(150), nullable=True)
    message = Column(Text, nullable=True)

    category = Column(
        String(50),
        nullable=False,
        default="GENERAL",
    )

    status = Column(
        String(30),
        nullable=False,
        default="NEW",
    )

    assigned_to = Column(
        BIGINT(unsigned=True),
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )


class AdmissionFollowUp(Base):
    __tablename__ = "admission_followups"

    followup_id = Column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )

    inquiry_id = Column(
        BIGINT(unsigned=True),
        ForeignKey(
            "admission_inquiries.inquiry_id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    officer_id = Column(
        BIGINT(unsigned=True),
        ForeignKey("users.user_id"),
        nullable=False,
    )

    notes = Column(Text, nullable=False)

    next_followup_at = Column(
        DateTime,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )


class AdmissionApplication(Base):
    __tablename__ = "admission_applications"

    application_id = Column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )

    inquiry_id = Column(
        BIGINT(unsigned=True),
        ForeignKey(
            "admission_inquiries.inquiry_id",
            ondelete="RESTRICT",
        ),
        nullable=False,
        unique=True,
    )

    student_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(20), nullable=False)
    program = Column(String(150), nullable=False)
    qualification = Column(String(150), nullable=True)

    application_status = Column(
        String(30),
        nullable=False,
        default="PENDING_REVIEW",
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )