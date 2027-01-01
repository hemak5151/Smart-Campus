import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models.auth import User, UserRole, Role
from app.models.admission import (
    AdmissionInquiry,
    AdmissionFollowUp,
    AdmissionApplication,
)

from app.schemas.admission import (
    AdmissionInquiryCreate,
    AdmissionInquiryResponse,
    AdmissionInquiryStatusUpdate,
    AdmissionFollowUpCreate,
    AdmissionFollowUpResponse,
    AdmissionInquiryTracking,
)


router = APIRouter(
    prefix="/admissions",
    tags=["Admissions"],
)


ALLOWED_INQUIRY_STATUSES = {
    "NEW",
    "CONTACTED",
    "IN_PROGRESS",
    "VISIT_SCHEDULED",
    "CONVERTED",
    "CLOSED",
}


ALLOWED_APPLICATION_STATUSES = {
    "PENDING_REVIEW",
    "UNDER_REVIEW",
    "ACCEPTED",
    "REJECTED",
    "WAITLISTED",
}


class AdmissionApplicationStatusPayload(BaseModel):
    application_status: str = Field(
        min_length=3,
        max_length=30,
    )


# ---------------------------------------------------------
# AUTHORIZATION
# ---------------------------------------------------------

def require_admission_officer(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assignment = (
        db.query(UserRole)
        .join(
            Role,
            UserRole.role_id == Role.role_id,
        )
        .filter(
            UserRole.user_id == current_user.user_id,
            Role.role_code == "ADMISSION",
        )
        .first()
    )

    if not assignment:
        raise HTTPException(
            status_code=403,
            detail="Admission officer access required.",
        )

    return current_user


# ---------------------------------------------------------
# COMMON HELPERS
# ---------------------------------------------------------

def get_inquiry_or_404(
    db: Session,
    inquiry_id: int,
):
    inquiry = (
        db.query(AdmissionInquiry)
        .filter(
            AdmissionInquiry.inquiry_id == inquiry_id
        )
        .first()
    )

    if not inquiry:
        raise HTTPException(
            status_code=404,
            detail="Inquiry not found.",
        )

    return inquiry


def get_application_or_404(
    db: Session,
    application_id: int,
):
    application = (
        db.query(AdmissionApplication)
        .filter(
            AdmissionApplication.application_id == application_id
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Admission application not found.",
        )

    return application


def application_to_dict(application: AdmissionApplication):
    return {
        "application_id": application.application_id,
        "inquiry_id": application.inquiry_id,
        "student_name": application.student_name,
        "email": application.email,
        "phone": application.phone,
        "program": application.program,
        "qualification": application.qualification,
        "application_status": application.application_status,
        "created_at": application.created_at,
        "updated_at": application.updated_at,
    }


def inquiry_detail_dict(
    db: Session,
    inquiry: AdmissionInquiry,
):
    followups = (
        db.query(AdmissionFollowUp)
        .filter(
            AdmissionFollowUp.inquiry_id == inquiry.inquiry_id
        )
        .order_by(
            AdmissionFollowUp.created_at.desc()
        )
        .all()
    )

    return {
        "inquiry_id": inquiry.inquiry_id,
        "tracking_code": inquiry.tracking_code,
        "student_name": inquiry.student_name,
        "email": inquiry.email,
        "phone": inquiry.phone,
        "program": inquiry.program,
        "qualification": inquiry.qualification,
        "message": inquiry.message,
        "category": inquiry.category,
        "status": inquiry.status,
        "assigned_to": inquiry.assigned_to,
        "created_at": inquiry.created_at,
        "updated_at": inquiry.updated_at,
        "followups": [
            {
                "followup_id": item.followup_id,
                "inquiry_id": item.inquiry_id,
                "officer_id": item.officer_id,
                "notes": item.notes,
                "next_followup_at": item.next_followup_at,
                "created_at": item.created_at,
            }
            for item in followups
        ],
    }


# ---------------------------------------------------------
# STUDENT: SUBMIT ADMISSION INQUIRY
# ---------------------------------------------------------

@router.post(
    "/inquiries",
    response_model=AdmissionInquiryResponse,
    status_code=201,
)
def create_admission_inquiry(
    payload: AdmissionInquiryCreate,
    db: Session = Depends(get_db),
):
    inquiry_data = payload.model_dump(
        exclude_unset=True
    )

    inquiry = AdmissionInquiry(
        **inquiry_data,
        tracking_code=str(uuid.uuid4()),
        category="GENERAL",
        status="NEW",
    )

    try:
        db.add(inquiry)
        db.commit()
        db.refresh(inquiry)

        return inquiry

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to submit admission inquiry.",
        )


# ---------------------------------------------------------
# STUDENT: TRACK INQUIRY
# ---------------------------------------------------------

@router.get(
    "/track/{tracking_code}",
    response_model=AdmissionInquiryTracking,
)
def track_admission_inquiry(
    tracking_code: str,
    email: str = Query(...),
    db: Session = Depends(get_db),
):
    inquiry = (
        db.query(AdmissionInquiry)
        .filter(
            AdmissionInquiry.tracking_code == tracking_code,
            func.lower(AdmissionInquiry.email)
            == email.strip().lower(),
        )
        .first()
    )

    if not inquiry:
        raise HTTPException(
            status_code=404,
            detail=(
                "No inquiry found with the supplied "
                "tracking code and email."
            ),
        )

    return inquiry


# ---------------------------------------------------------
# OFFICER: LIST AND SEARCH INQUIRIES
# ---------------------------------------------------------

@router.get(
    "/inquiries",
    response_model=list[AdmissionInquiryResponse],
)
def get_admission_inquiries(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    query = db.query(AdmissionInquiry)

    if status:
        status_value = status.strip().upper()

        if status_value not in ALLOWED_INQUIRY_STATUSES:
            raise HTTPException(
                status_code=400,
                detail="Invalid inquiry status.",
            )

        query = query.filter(
            AdmissionInquiry.status == status_value
        )

    if search and search.strip():
        term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                AdmissionInquiry.student_name.ilike(term),
                AdmissionInquiry.email.ilike(term),
                AdmissionInquiry.phone.ilike(term),
                AdmissionInquiry.program.ilike(term),
                AdmissionInquiry.tracking_code.ilike(term),
            )
        )

    return (
        query.order_by(
            AdmissionInquiry.created_at.desc()
        ).all()
    )


# ---------------------------------------------------------
# OFFICER: VIEW INQUIRY DETAILS AND FOLLOW-UP HISTORY
# ---------------------------------------------------------

@router.get("/inquiries/{inquiry_id}")
def get_admission_inquiry(
    inquiry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    inquiry = get_inquiry_or_404(
        db,
        inquiry_id,
    )

    return inquiry_detail_dict(
        db,
        inquiry,
    )


# ---------------------------------------------------------
# OFFICER: UPDATE INQUIRY STATUS OR ASSIGNMENT
# ---------------------------------------------------------

@router.patch(
    "/inquiries/{inquiry_id}",
    response_model=AdmissionInquiryResponse,
)
def update_admission_inquiry(
    inquiry_id: int,
    payload: AdmissionInquiryStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    inquiry = get_inquiry_or_404(
        db,
        inquiry_id,
    )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update information supplied.",
        )

    if "status" in update_data:
        new_status = update_data["status"]

        if not isinstance(new_status, str):
            raise HTTPException(
                status_code=400,
                detail="Invalid inquiry status.",
            )

        new_status = new_status.strip().upper()

        if new_status not in ALLOWED_INQUIRY_STATUSES:
            raise HTTPException(
                status_code=400,
                detail="Invalid inquiry status.",
            )

        if (
            inquiry.status == "CONVERTED"
            and new_status != "CONVERTED"
        ):
            raise HTTPException(
                status_code=400,
                detail="A converted inquiry cannot be reverted.",
            )

        if new_status == "CONVERTED":
            existing_application = (
                db.query(AdmissionApplication)
                .filter(
                    AdmissionApplication.inquiry_id
                    == inquiry.inquiry_id
                )
                .first()
            )

            if not existing_application:
                application = AdmissionApplication(
                    inquiry_id=inquiry.inquiry_id,
                    student_name=inquiry.student_name,
                    email=inquiry.email,
                    phone=inquiry.phone,
                    program=inquiry.program,
                    qualification=inquiry.qualification,
                    application_status="PENDING_REVIEW",
                )

                db.add(application)

            inquiry.status = "CONVERTED"

        else:
            inquiry.status = new_status

    if "assigned_to" in update_data:
        assigned_to = update_data["assigned_to"]

        if assigned_to is not None:
            assigned_user = (
                db.query(User)
                .filter(
                    User.user_id == assigned_to
                )
                .first()
            )

            if not assigned_user:
                raise HTTPException(
                    status_code=404,
                    detail="Assigned user not found.",
                )

        inquiry.assigned_to = assigned_to

    inquiry.updated_at = datetime.utcnow()

    try:
        db.commit()
        db.refresh(inquiry)

        return inquiry

    except IntegrityError:
        db.rollback()

        # A concurrent conversion may have created the
        # application after our initial existence check.
        existing_application = (
            db.query(AdmissionApplication)
            .filter(
                AdmissionApplication.inquiry_id
                == inquiry_id
            )
            .first()
        )

        if (
            existing_application
            and inquiry.status == "CONVERTED"
        ):
            db.refresh(inquiry)
            return inquiry

        raise HTTPException(
            status_code=409,
            detail=(
                "The inquiry could not be converted because "
                "an application already exists."
            ),
        )

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update admission inquiry.",
        )


# ---------------------------------------------------------
# OFFICER: ADD FOLLOW-UP
# ---------------------------------------------------------

@router.post(
    "/inquiries/{inquiry_id}/follow-ups",
    response_model=AdmissionFollowUpResponse,
    status_code=201,
)
def create_admission_followup(
    inquiry_id: int,
    payload: AdmissionFollowUpCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    get_inquiry_or_404(
        db,
        inquiry_id,
    )

    followup = AdmissionFollowUp(
        inquiry_id=inquiry_id,
        officer_id=current_user.user_id,
        **payload.model_dump(exclude_unset=True),
    )

    try:
        db.add(followup)
        db.commit()
        db.refresh(followup)

        return followup

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save follow-up.",
        )


# ---------------------------------------------------------
# OFFICER: GET FOLLOW-UP HISTORY
# ---------------------------------------------------------

@router.get(
    "/inquiries/{inquiry_id}/follow-ups",
    response_model=list[AdmissionFollowUpResponse],
)
def get_admission_followups(
    inquiry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    get_inquiry_or_404(
        db,
        inquiry_id,
    )

    return (
        db.query(AdmissionFollowUp)
        .filter(
            AdmissionFollowUp.inquiry_id == inquiry_id
        )
        .order_by(
            AdmissionFollowUp.created_at.desc()
        )
        .all()
    )


# ---------------------------------------------------------
# OFFICER: GET APPLICATION CREATED FROM AN INQUIRY
# ---------------------------------------------------------

@router.get(
    "/inquiries/{inquiry_id}/application"
)
def get_inquiry_application(
    inquiry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    get_inquiry_or_404(
        db,
        inquiry_id,
    )

    application = (
        db.query(AdmissionApplication)
        .filter(
            AdmissionApplication.inquiry_id == inquiry_id
        )
        .first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail=(
                "No admission application exists "
                "for this inquiry."
            ),
        )

    return application_to_dict(application)


# ---------------------------------------------------------
# OFFICER: LIST AND SEARCH APPLICATIONS
# ---------------------------------------------------------

@router.get("/applications")
def get_admission_applications(
    search: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    query = db.query(AdmissionApplication)

    if status:
        status_value = status.strip().upper()

        if status_value not in ALLOWED_APPLICATION_STATUSES:
            raise HTTPException(
                status_code=400,
                detail="Invalid application status.",
            )

        query = query.filter(
            AdmissionApplication.application_status
            == status_value
        )

    if search and search.strip():
        term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                AdmissionApplication.student_name.ilike(term),
                AdmissionApplication.email.ilike(term),
                AdmissionApplication.phone.ilike(term),
                AdmissionApplication.program.ilike(term),
            )
        )

    applications = (
        query.order_by(
            AdmissionApplication.created_at.desc()
        ).all()
    )

    return [
        application_to_dict(application)
        for application in applications
    ]


# ---------------------------------------------------------
# OFFICER: UPDATE APPLICATION REVIEW STATUS
# ---------------------------------------------------------

@router.patch("/applications/{application_id}")
def update_admission_application(
    application_id: int,
    payload: AdmissionApplicationStatusPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admission_officer),
):
    application = get_application_or_404(
        db,
        application_id,
    )

    new_status = payload.application_status.strip().upper()

    if new_status not in ALLOWED_APPLICATION_STATUSES:
        raise HTTPException(
            status_code=400,
            detail="Invalid application status.",
        )

    application.application_status = new_status
    application.updated_at = datetime.utcnow()

    try:
        db.commit()
        db.refresh(application)

        return application_to_dict(application)

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update admission application.",
        )