
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import (
    ApprovalWorkflow,
    ApprovalStep,
    ApprovalInstance,
    User,
    UserRole,
)
from app.services.notifications import create_notification


def notify_step_approvers(
    db: Session,
    step: ApprovalStep,
    instance_id: int,
):
    query = db.query(User).filter(
        User.account_status == "ACTIVE"
    )

    if step.approver_user_id:
        query = query.filter(
            User.user_id == step.approver_user_id
        )
    else:
        query = (
            query.join(UserRole, UserRole.user_id == User.user_id)
            .filter(UserRole.role_id == step.approver_role_id)
        )

    if step.department_id:
        query = query.filter(
            User.department_id == step.department_id
        )

    recipients = query.all()

    if not recipients:
        raise HTTPException(
            status_code=409,
            detail=(
                f"No active approvers found for approval step "
                f"'{step.step_name}'."
            ),
        )

    for user in recipients:
        create_notification(
            db=db,
            recipient_id=user.user_id,
            title="Approval Required",
            message=(
                f"Approval instance #{instance_id} is awaiting your action."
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
    workflows = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.module_code == module_code.upper(),
            ApprovalWorkflow.is_active.is_(True),
        )
        .all()
    )

    if not workflows:
        return None

    if len(workflows) > 1:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Multiple active approval workflows exist for "
                f"{module_code}. Keep only one active workflow."
            ),
        )

    # Lock the workflow row so concurrent submissions using this
    # workflow are serialized until the surrounding transaction commits.
    workflow = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.workflow_id == workflows[0].workflow_id,
            ApprovalWorkflow.is_active.is_(True),
        )
        .with_for_update()
        .first()
    )

    if not workflow:
        raise HTTPException(
            status_code=409,
            detail="The configured approval workflow is no longer active.",
        )

    # Use a locking read to see the latest committed state after
    # acquiring the workflow lock.
    existing_instance = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.subject_type == subject_type.upper(),
            ApprovalInstance.subject_id == subject_id,
            ApprovalInstance.approval_status == "IN_PROGRESS",
        )
        .with_for_update()
        .first()
    )

    if existing_instance:
        raise HTTPException(
            status_code=409,
            detail="An approval workflow is already in progress for this record.",
        )

    steps = (
        db.query(ApprovalStep)
        .filter(ApprovalStep.workflow_id == workflow.workflow_id)
        .order_by(ApprovalStep.step_order.asc())
        .all()
    )

    if not steps:
        raise HTTPException(
            status_code=409,
            detail="The configured approval workflow has no steps.",
        )

    first_step = steps[0]

    instance = ApprovalInstance(
        workflow_id=workflow.workflow_id,
        subject_type=subject_type.upper(),
        subject_id=subject_id,
        current_step_id=first_step.step_id,
        initiated_by=initiated_by,
        approval_status="IN_PROGRESS",
    )

    db.add(instance)
    db.flush()

    notify_step_approvers(db, first_step, instance.instance_id)

    return instance


def prevent_direct_approval_bypass(
    db: Session,
    subject_type: str,
    subject_id: int,
):
    instance = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.subject_type == subject_type.upper(),
            ApprovalInstance.subject_id == subject_id,
            ApprovalInstance.approval_status == "IN_PROGRESS",
        )
        .first()
    )

    if instance:
        raise HTTPException(
            status_code=409,
            detail=(
                "This record is under a configurable approval workflow. "
                "Use the Approval Workflows page to review it."
            ),
        )
