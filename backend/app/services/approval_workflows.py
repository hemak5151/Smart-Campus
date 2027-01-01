from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    ApprovalWorkflow,
    ApprovalStep,
    ApprovalInstance,
    User,
    UserRole,
    Role,
    StaffRequest,
    ResourceRequisition,
    EventApproval,
    Department,
)

from app.services.notifications import create_notification


SUBJECT_MODELS = {
    "STAFF_REQUEST": (StaffRequest, "request_id"),
    "REQUISITION": (ResourceRequisition, "requisition_id"),
    "EVENT": (EventApproval, "event_id"),
}


def user_has_role(
    db: Session,
    user_id: int,
    role_codes,
) -> bool:
    return (
        db.query(UserRole)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            UserRole.user_id == user_id,
            Role.role_code.in_(role_codes),
            Role.is_active.is_(True),
        )
        .first()
        is not None
    )


def get_subject(
    db: Session,
    subject_type: str,
    subject_id: int,
):
    subject_info = SUBJECT_MODELS.get(subject_type.upper())

    if not subject_info:
        raise HTTPException(
            status_code=400,
            detail="Unsupported approval subject type.",
        )

    model, id_field = subject_info

    subject = (
        db.query(model)
        .filter(getattr(model, id_field) == subject_id)
        .first()
    )

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Approval submission not found.",
        )

    return subject


def get_subject_department_id(
    db: Session,
    subject_type: str,
    subject_id: int,
):
    subject = get_subject(db, subject_type, subject_id)

    requester = (
        db.query(User)
        .filter(User.user_id == subject.user_id)
        .first()
    )

    return requester.department_id if requester else None


def step_matches_role(
    db: Session,
    step: ApprovalStep,
    role_code: str,
) -> bool:
    role_code = role_code.upper()

    if step.approver_role_id is not None:
        return (
            db.query(Role)
            .filter(
                Role.role_id == step.approver_role_id,
                Role.role_code == role_code,
                Role.is_active.is_(True),
            )
            .first()
            is not None
        )

    if step.approver_user_id is not None:
        return user_has_role(
            db,
            step.approver_user_id,
            [role_code],
        )

    return False


def get_required_requisition_role(
    db: Session,
    subject: ResourceRequisition,
) -> str:
    requester = (
        db.query(User)
        .filter(User.user_id == subject.user_id)
        .first()
    )

    if not requester or requester.department_id is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "The requisition requester must belong "
                "to a department."
            ),
        )

    department = (
        db.query(Department)
        .filter(
            Department.department_id == requester.department_id
        )
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=409,
            detail="The requester's department was not found.",
        )

    amount = subject.estimated_cost
    limit = department.spending_limit

    if (
        amount is not None
        and limit is not None
        and amount <= limit
    ):
        return "HOD"
    if not requester or requester.department_id is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "The requisition requester must belong "
                "to a department."
            ),
        )

    return "ADMIN"


def notify_step_approvers(
    db: Session,
    step: ApprovalStep,
    instance_id: int,
):
    """Notify eligible approvers for the current step."""

    instance = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.instance_id == instance_id
        )
        .first()
    )

    if not instance:
        raise HTTPException(
            status_code=404,
            detail="Approval instance not found.",
        )

    subject_department_id = get_subject_department_id(
        db,
        instance.subject_type,
        instance.subject_id,
    )

    query = db.query(User).filter(
        User.account_status == "ACTIVE"
    )

    if step.approver_user_id is not None:
        query = query.filter(
            User.user_id == step.approver_user_id
        )

    elif step.approver_role_id is not None:
        query = (
            query.join(
                UserRole,
                UserRole.user_id == User.user_id,
            )
            .join(
                Role,
                Role.role_id == UserRole.role_id,
            )
            .filter(
                UserRole.role_id == step.approver_role_id,
                Role.is_active.is_(True),
            )
        )

    else:
        raise HTTPException(
            status_code=409,
            detail="Approval step has no configured approver.",
        )

    if step.department_id is not None:
        if subject_department_id != step.department_id:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Approval step department does not match "
                    "the submission department."
                ),
            )

        query = query.filter(
            User.department_id == step.department_id
        )

    else:
        is_hod_step = step_matches_role(db, step, "HOD")

        if is_hod_step:
            if subject_department_id is None:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        "Cannot route HOD approval because "
                        "the submission has no department."
                    ),
                )

            query = query.filter(
                User.department_id == subject_department_id
            )

    recipients = query.distinct().all()

    if not recipients:
        raise HTTPException(
            status_code=409,
            detail=(
                "No eligible approvers found for approval "
                f"step '{step.step_name}'."
            ),
        )

    for recipient in recipients:
        create_notification(
            db=db,
            recipient_id=recipient.user_id,
            title="Approval Required",
            message=(
                "An approval is waiting for your action: "
                f"{step.step_name}."
            ),
            related_module="APPROVAL",
            related_record_id=instance_id,
        )


def start_configured_approval(
    db: Session,
    module_code: str,
    subject_type: str,
    subject_id: int,
    initiated_by: int,
):
    module_code = module_code.upper()
    subject_type = subject_type.upper()

    if (
        subject_type not in SUBJECT_MODELS
        or module_code != subject_type
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid approval module or subject type.",
        )

    workflows = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.module_code == module_code,
            ApprovalWorkflow.is_active.is_(True),
        )
        .all()
    )

    if not workflows:
        if module_code == "REQUISITION":
            raise HTTPException(
                status_code=409,
                detail=(
                    "No active requisition approval workflow "
                    "is configured."
                ),
            )

        return None

    if len(workflows) > 1:
        raise HTTPException(
            status_code=409,
            detail=(
                "Multiple active approval workflows exist "
                f"for {module_code}."
            ),
        )

    workflow = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.workflow_id
            == workflows[0].workflow_id,
            ApprovalWorkflow.is_active.is_(True),
        )
        .with_for_update()
        .first()
    )

    if not workflow:
        raise HTTPException(
            status_code=409,
            detail="The approval workflow is no longer active.",
        )

    subject = get_subject(db, subject_type, subject_id)

    existing_instance = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.subject_type == subject_type,
            ApprovalInstance.subject_id == subject_id,
            ApprovalInstance.approval_status == "IN_PROGRESS",
        )
        .with_for_update()
        .first()
    )

    if existing_instance:
        raise HTTPException(
            status_code=409,
            detail=(
                "An approval workflow is already in progress "
                "for this record."
            ),
        )

    steps = (
        db.query(ApprovalStep)
        .filter(
            ApprovalStep.workflow_id == workflow.workflow_id
        )
        .order_by(ApprovalStep.step_order.asc())
        .all()
    )

    if not steps:
        raise HTTPException(
            status_code=409,
            detail="The approval workflow has no steps.",
        )

    selected_step = steps[0]

    if module_code == "REQUISITION":
        required_role = get_required_requisition_role(
            db,
            subject,
        )

        department_id = get_subject_department_id(
            db,
            subject_type,
            subject_id,
        )

        matching_steps = [
            step
            for step in steps
            if step_matches_role(db, step, required_role)
            and (
                step.department_id is None
                or step.department_id == department_id
            )
        ]

        if not matching_steps:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"No eligible {required_role} approval "
                    "step is configured."
                ),
            )

        selected_step = matching_steps[0]

    instance = ApprovalInstance(
        workflow_id=workflow.workflow_id,
        subject_type=subject_type,
        subject_id=subject_id,
        current_step_id=selected_step.step_id,
        initiated_by=initiated_by,
        approval_status="IN_PROGRESS",
    )

    db.add(instance)
    db.flush()

    notify_step_approvers(
        db,
        selected_step,
        instance.instance_id,
    )

    return instance


def prevent_direct_approval_bypass(
    db: Session,
    subject_type: str,
    subject_id: int,
):
    instance = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.subject_type
            == subject_type.upper(),
            ApprovalInstance.subject_id == subject_id,
            ApprovalInstance.approval_status == "IN_PROGRESS",
        )
        .first()
    )

    if instance:
        raise HTTPException(
            status_code=409,
            detail=(
                "This record is under a configurable approval "
                "workflow. Use the Approval Workflows page "
                "to review it."
            ),
        )