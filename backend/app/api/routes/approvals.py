
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.api.permissions import require_permission
from app.db.database import get_db
from app.models import (
    User,
    UserRole,
    Role,
    ApprovalWorkflow,
    ApprovalStep,
    ApprovalInstance,
    ApprovalAction,
    StaffRequest,
    ResourceRequisition,
    EventApproval,
)
from app.schemas.approval import (
    ApprovalWorkflowCreate,
    ApprovalInstanceCreate,
    ApprovalActionCreate,
)
from app.services.notifications import create_notification
from app.services.approval_workflows import notify_step_approvers


router = APIRouter(
    prefix="/api/v1/approvals",
    tags=["Configurable Approval Workflows"],
)


SUBJECT_MODELS = {
    "STAFF_REQUEST": (StaffRequest, "request_id"),
    "REQUISITION": (ResourceRequisition, "requisition_id"),
    "EVENT": (EventApproval, "event_id"),
}


def get_subject(db: Session, subject_type: str, subject_id: int):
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
            detail="Subject not found.",
        )

    return subject


def get_first_available_value(subject, fields):
    """Return the first non-empty value from the supplied model attributes."""
    for field in fields:
        value = getattr(subject, field, None)

        if value is not None and value != "":
            return value

    return None


def get_approval_subject_details(subject_type: str, subject):
    """
    Extract submission information without assuming every subject model
    contains exactly the same fields.
    """
    field_map = {
        "STAFF_REQUEST": [
            ("Subject", ("subject", "title", "request_title")),
            ("Category", ("category", "request_type")),
            (
                "Description / Reason",
                ("description", "reason", "details", "purpose"),
            ),
            ("Remarks", ("remarks",)),
        ],
        "REQUISITION": [
            ("Item", ("item_name", "item", "resource_name", "title")),
            ("Category", ("category", "item_category")),
            ("Quantity", ("quantity",)),
            (
                "Estimated Cost",
                ("estimated_cost", "estimated_amount", "total_cost"),
            ),
            (
                "Justification",
                ("justification", "reason", "description", "purpose"),
            ),
            ("Remarks", ("remarks",)),
        ],
        "EVENT": [
            ("Event", ("event_name", "title", "subject", "name")),
            ("Category", ("event_type", "category")),
            (
                "Description / Purpose",
                ("description", "purpose", "reason", "details"),
            ),
            ("Venue", ("venue", "location")),
            ("Remarks", ("remarks",)),
        ],
    }

    details = []

    for label, candidates in field_map.get(subject_type.upper(), []):
        value = get_first_available_value(subject, candidates)

        if value is not None:
            details.append({
                "label": label,
                "value": str(value),
            })

    return details


def is_admin_user(db: Session, user: User) -> bool:
    """Check whether the user has an active Administrator role."""
    return (
        db.query(UserRole)
        .join(Role, Role.role_id == UserRole.role_id)
        .filter(
            UserRole.user_id == user.user_id,
            Role.role_code.in_(["ADMIN", "ADMINISTRATOR"]),
            Role.is_active.is_(True),
        )
        .first()
        is not None
    )


def can_user_act_on_step(
    db: Session,
    step: ApprovalStep | None,
    user: User,
) -> bool:
    """Check whether a user can act on a step, including admin override."""
    if not step:
        return False

    # Administrators can act on any active approval step.
    if is_admin_user(db, user):
        return True

    if step.approver_user_id:
        authorized = step.approver_user_id == user.user_id
    else:
        authorized = (
            db.query(UserRole)
            .join(Role, Role.role_id == UserRole.role_id)
            .filter(
                UserRole.user_id == user.user_id,
                UserRole.role_id == step.approver_role_id,
                Role.is_active.is_(True),
            )
            .first()
            is not None
        )

    if step.department_id and user.department_id != step.department_id:
        authorized = False

    return authorized


@router.post("/workflows", status_code=201)
def create_workflow(
    data: ApprovalWorkflowCreate,
    current_user: User = Depends(
        require_permission("APPROVAL_WORKFLOW_MANAGE")
    ),
    db: Session = Depends(get_db),
):
    module_code = data.module_code.upper()

    if module_code not in SUBJECT_MODELS:
        raise HTTPException(
            status_code=400,
            detail="Invalid module code.",
        )

    existing_workflow = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.module_code == module_code,
            ApprovalWorkflow.is_active.is_(True),
        )
        .first()
    )

    if existing_workflow:
        raise HTTPException(
            status_code=409,
            detail=(
                f"An active approval workflow already exists for "
                f"{module_code}. Deactivate it before creating another."
            ),
        )

    orders = [step.step_order for step in data.steps]

    if len(orders) != len(set(orders)):
        raise HTTPException(
            status_code=400,
            detail="Approval step orders must be unique.",
        )

    for step in data.steps:
        if bool(step.approver_user_id) == bool(step.approver_role_id):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Each step must specify either an approver user "
                    "or an approver role."
                ),
            )

        if step.approver_user_id:
            approver = (
                db.query(User)
                .filter(
                    User.user_id == step.approver_user_id,
                    User.account_status == "ACTIVE",
                )
                .first()
            )

            if not approver:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Approver user {step.approver_user_id} "
                        "does not exist or is inactive."
                    ),
                )

            if (
                step.department_id
                and approver.department_id != step.department_id
            ):
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "The selected user approver does not belong "
                        "to the specified department."
                    ),
                )

        else:
            role = (
                db.query(Role)
                .filter(
                    Role.role_id == step.approver_role_id,
                    Role.is_active.is_(True),
                )
                .first()
            )

            if not role:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Approver role {step.approver_role_id} "
                        "does not exist or is inactive."
                    ),
                )

    workflow = ApprovalWorkflow(
        workflow_name=data.workflow_name,
        module_code=module_code,
        description=data.description,
        created_by=current_user.user_id,
    )

    db.add(workflow)
    db.flush()

    for step_data in sorted(
        data.steps,
        key=lambda item: item.step_order,
    ):
        step = ApprovalStep(
            workflow_id=workflow.workflow_id,
            step_order=step_data.step_order,
            step_name=step_data.step_name,
            approver_role_id=step_data.approver_role_id,
            approver_user_id=step_data.approver_user_id,
            department_id=step_data.department_id,
            is_mandatory=step_data.is_mandatory,
        )
        db.add(step)

    db.commit()
    db.refresh(workflow)

    return {
        "message": "Approval workflow created successfully.",
        "workflow_id": workflow.workflow_id,
        "workflow_name": workflow.workflow_name,
        "module_code": workflow.module_code,
    }


@router.get("/workflows")
def list_workflows(
    current_user: User = Depends(require_permission("APPROVAL_VIEW")),
    db: Session = Depends(get_db),
):
    workflows = (
        db.query(ApprovalWorkflow)
        .order_by(ApprovalWorkflow.workflow_id.desc())
        .all()
    )

    return [
        {
            "workflow_id": workflow.workflow_id,
            "workflow_name": workflow.workflow_name,
            "module_code": workflow.module_code,
            "description": workflow.description,
            "is_active": workflow.is_active,
            "steps": [
                {
                    "step_id": step.step_id,
                    "step_order": step.step_order,
                    "step_name": step.step_name,
                    "approver_role_id": step.approver_role_id,
                    "approver_user_id": step.approver_user_id,
                    "department_id": step.department_id,
                    "is_mandatory": step.is_mandatory,
                }
                for step in (
                    db.query(ApprovalStep)
                    .filter(
                        ApprovalStep.workflow_id == workflow.workflow_id
                    )
                    .order_by(ApprovalStep.step_order)
                    .all()
                )
            ],
        }
        for workflow in workflows
    ]


@router.post("/instances", status_code=201)
def start_approval(
    data: ApprovalInstanceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    subject_type = data.subject_type.upper()

    workflow = (
        db.query(ApprovalWorkflow)
        .filter(
            ApprovalWorkflow.workflow_id == data.workflow_id,
            ApprovalWorkflow.is_active.is_(True),
            ApprovalWorkflow.module_code == subject_type,
        )
        .with_for_update()
        .first()
    )

    if not workflow:
        raise HTTPException(
            status_code=404,
            detail="Active workflow not found for this module.",
        )

    subject = get_subject(db, subject_type, data.subject_id)

    if subject.user_id != current_user.user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only initiate approval for your own submission.",
        )

    if subject.status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="Only pending submissions can enter an approval workflow.",
        )

    existing = (
        db.query(ApprovalInstance)
        .filter(
            ApprovalInstance.subject_type == subject_type,
            ApprovalInstance.subject_id == data.subject_id,
            ApprovalInstance.approval_status == "IN_PROGRESS",
        )
        .with_for_update()
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=400,
            detail=(
                "An approval workflow is already in progress "
                "for this submission."
            ),
        )

    first_step = (
        db.query(ApprovalStep)
        .filter(ApprovalStep.workflow_id == workflow.workflow_id)
        .order_by(ApprovalStep.step_order)
        .first()
    )

    if not first_step:
        raise HTTPException(
            status_code=400,
            detail="This workflow has no approval steps.",
        )

    instance = ApprovalInstance(
        workflow_id=workflow.workflow_id,
        subject_type=subject_type,
        subject_id=data.subject_id,
        current_step_id=first_step.step_id,
        initiated_by=current_user.user_id,
        approval_status="IN_PROGRESS",
    )

    db.add(instance)
    db.flush()

    notify_step_approvers(db, first_step, instance.instance_id)

    db.commit()
    db.refresh(instance)

    return {
        "message": "Approval workflow started.",
        "instance_id": instance.instance_id,
        "current_step": first_step.step_name,
        "approval_status": instance.approval_status,
    }


@router.get("/instances")
def list_instances(
    current_user: User = Depends(require_permission("APPROVAL_VIEW")),
    db: Session = Depends(get_db),
):
    instances = (
        db.query(ApprovalInstance)
        .order_by(ApprovalInstance.instance_id.desc())
        .all()
    )

    visible_instances = []
    is_admin = is_admin_user(db, current_user)

    for item in instances:
        current_step = (
            db.query(ApprovalStep)
            .filter(ApprovalStep.step_id == item.current_step_id)
            .first()
        )

        can_act = (
            item.approval_status == "IN_PROGRESS"
            and (
                is_admin
                or can_user_act_on_step(db, current_step, current_user)
            )
        )

        workflow_steps = (
            db.query(ApprovalStep)
            .filter(
                ApprovalStep.workflow_id == item.workflow_id
            )
            .all()
        )

        can_view_history = is_admin or any(
            can_user_act_on_step(db, step, current_user)
            for step in workflow_steps
        )

        if (
            item.initiated_by != current_user.user_id
            and not can_act
            and not can_view_history
        ):
            continue

        subject = get_subject(
            db,
            item.subject_type,
            item.subject_id,
        )

        submitter = (
            db.query(User)
            .filter(User.user_id == item.initiated_by)
            .first()
        )

        submitter_name = None

        if submitter:
            submitter_name = get_first_available_value(
                submitter,
                ("full_name", "name", "username", "email"),
            )

        visible_instances.append({
            "instance_id": item.instance_id,
            "workflow_id": item.workflow_id,
            "subject_type": item.subject_type,
            "subject_id": item.subject_id,
            "subject_details": get_approval_subject_details(
                item.subject_type,
                subject,
            ),
            "current_step_id": item.current_step_id,
            "can_act": can_act,
            "initiated_by": item.initiated_by,
            "initiated_by_name": (
                str(submitter_name) if submitter_name else None
            ),
            "approval_status": item.approval_status,
            "started_at": item.started_at,
            "completed_at": item.completed_at,
        })

    return visible_instances


@router.post("/instances/{instance_id}/action")
def take_approval_action(
    instance_id: int,
    data: ApprovalActionCreate,
    current_user: User = Depends(require_permission("APPROVAL_ACTION")),
    db: Session = Depends(get_db),
):
    action_type = data.action_type.upper()

    if action_type not in {"APPROVED", "REJECTED", "COMMENTED"}:
        raise HTTPException(
            status_code=400,
            detail="Action must be APPROVED, REJECTED, or COMMENTED.",
        )

    instance = (
        db.query(ApprovalInstance)
        .filter(ApprovalInstance.instance_id == instance_id)
        .with_for_update()
        .first()
    )

    if not instance:
        raise HTTPException(
            status_code=404,
            detail="Approval instance not found.",
        )

    if instance.approval_status != "IN_PROGRESS":
        raise HTTPException(
            status_code=400,
            detail="This approval workflow is already completed.",
        )

    step = (
        db.query(ApprovalStep)
        .filter(ApprovalStep.step_id == instance.current_step_id)
        .first()
    )

    if not step:
        raise HTTPException(
            status_code=400,
            detail="Current approval step not found.",
        )

    is_admin = is_admin_user(db, current_user)

    authorized = (
        is_admin
        or can_user_act_on_step(db, step, current_user)
    )

    if not authorized:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to act on this approval step.",
        )

    action = ApprovalAction(
        instance_id=instance.instance_id,
        step_id=step.step_id,
        acted_by=current_user.user_id,
        action_type=action_type,
        comments=data.comments,
    )

    db.add(action)

    if action_type == "COMMENTED":
        db.commit()
        return {"message": "Comment added successfully."}

    subject = get_subject(
        db,
        instance.subject_type,
        instance.subject_id,
    )

    if action_type == "REJECTED":
        instance.approval_status = "REJECTED"
        instance.completed_at = datetime.now()
        subject.status = "REJECTED"

        if hasattr(subject, "reviewed_by"):
            subject.reviewed_by = current_user.user_id

        if data.comments:
            subject.remarks = data.comments

        create_notification(
            db=db,
            recipient_id=instance.initiated_by,
            title="Approval Rejected",
            message=(
                f"Your {instance.subject_type.lower()} "
                "submission has been rejected."
            ),
            related_module="APPROVAL",
            related_record_id=instance.instance_id,
        )

    else:
        next_step = None

        # Normal approvers follow the configured sequence.
        # Administrators can make a final decision at any step.
        if not is_admin:
            next_step = (
                db.query(ApprovalStep)
                .filter(
                    ApprovalStep.workflow_id == instance.workflow_id,
                    ApprovalStep.step_order > step.step_order,
                )
                .order_by(ApprovalStep.step_order)
                .first()
            )

        if next_step:
            instance.current_step_id = next_step.step_id

            notify_step_approvers(
                db,
                next_step,
                instance.instance_id,
            )

        else:
            instance.approval_status = "APPROVED"
            instance.completed_at = datetime.now()
            subject.status = "APPROVED"

            if hasattr(subject, "reviewed_by"):
                subject.reviewed_by = current_user.user_id

            if data.comments:
                subject.remarks = data.comments

            create_notification(
                db=db,
                recipient_id=instance.initiated_by,
                title="Approval Completed",
                message=(
                    f"Your {instance.subject_type.lower()} "
                    "submission has been approved."
                ),
                related_module="APPROVAL",
                related_record_id=instance.instance_id,
            )

    db.commit()

    return {
        "message": "Approval action recorded successfully.",
        "action": action_type,
        "approval_status": instance.approval_status,
        "current_step_id": instance.current_step_id,
    }


@router.get("/instances/{instance_id}/history")
def get_approval_history(
    instance_id: int,
    current_user: User = Depends(require_permission("APPROVAL_VIEW")),
    db: Session = Depends(get_db),
):
    instance = (
        db.query(ApprovalInstance)
        .filter(ApprovalInstance.instance_id == instance_id)
        .first()
    )

    if not instance:
        raise HTTPException(
            status_code=404,
            detail="Approval instance not found.",
        )

    can_view = (
        instance.initiated_by == current_user.user_id
        or is_admin_user(db, current_user)
    )

    if not can_view:
        workflow_steps = (
            db.query(ApprovalStep)
            .filter(
                ApprovalStep.workflow_id == instance.workflow_id
            )
            .all()
        )

        can_view = any(
            can_user_act_on_step(db, step, current_user)
            for step in workflow_steps
        )

    if not can_view:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view this approval history.",
        )

    actions = (
        db.query(ApprovalAction)
        .filter(ApprovalAction.instance_id == instance_id)
        .order_by(ApprovalAction.action_at)
        .all()
    )

    return [
        {
            "action_id": item.action_id,
            "step_id": item.step_id,
            "acted_by": item.acted_by,
            "action_type": item.action_type,
            "comments": item.comments,
            "action_at": item.action_at,
        }
        for item in actions
    ]
