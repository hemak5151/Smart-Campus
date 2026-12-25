from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class ApprovalStepCreate(BaseModel):
    step_order: int = Field(gt=0)
    step_name: str = Field(min_length=2, max_length=150)
    approver_role_id: int | None = None
    approver_user_id: int | None = None
    department_id: int | None = None
    is_mandatory: bool = True


class ApprovalWorkflowCreate(BaseModel):
    workflow_name: str = Field(min_length=2, max_length=150)
    module_code: str = Field(min_length=2, max_length=50)
    description: str | None = None
    steps: list[ApprovalStepCreate] = Field(min_length=1)


class ApprovalWorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    workflow_id: int
    workflow_name: str
    module_code: str
    description: str | None
    is_active: bool


class ApprovalInstanceCreate(BaseModel):
    workflow_id: int
    subject_type: str = Field(min_length=2, max_length=50)
    subject_id: int


class ApprovalActionCreate(BaseModel):
    action_type: str
    comments: str | None = None


class ApprovalActionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    action_id: int
    instance_id: int
    step_id: int
    acted_by: int
    action_type: str
    comments: str | None
    action_at: datetime | None
