import { useCallback, useEffect, useState } from "react";
import "./ApprovalWorkflowsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

function getList(data, keys) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function ApprovalWorkflowsPage({ token, currentUser }) {
  const [instances, setInstances] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedInstance, setSelectedInstance] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [comments, setComments] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    try {
      const [instanceResponse, workflowResponse] = await Promise.all([
        fetch(`${API_BASE}/approvals/instances`, { headers }),
        fetch(`${API_BASE}/approvals/workflows`, { headers }),
      ]);

      if (!instanceResponse.ok) {
        throw new Error(
          instanceResponse.status === 403
            ? "You do not have permission to view approval instances."
            : "Unable to load approval instances.",
        );
      }

      if (!workflowResponse.ok) {
        throw new Error("Unable to load configured workflows.");
      }

      const instanceData = await instanceResponse.json();
      const workflowData = await workflowResponse.json();

      setInstances(getList(instanceData, ["instances", "items", "results"]));

      setWorkflows(getList(workflowData, ["workflows", "items", "results"]));
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function viewHistory(instance) {
    setSelectedInstance(instance);
    setHistory([]);
    setHistoryLoading(true);

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    try {
      const response = await fetch(
        `${API_BASE}/approvals/instances/${instance.instance_id}/history`,
        { headers },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load approval history.");
      }

      setHistory(getList(data, ["actions", "history", "items", "results"]));
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function submitAction(instance, actionType) {
    const instanceId = instance.instance_id;

    setActionLoading(instanceId);
    setError("");

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    try {
      const response = await fetch(
        `${API_BASE}/approvals/instances/${instanceId}/action`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            action_type: actionType,
            comments: comments[instanceId] || "",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit approval action.");
      }

      setComments((previous) => ({
        ...previous,
        [instanceId]: "",
      }));

      await loadData();

      if (selectedInstance?.instance_id === instanceId) {
        await viewHistory(instance);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  }

  const pendingInstances = instances.filter(
    (item) => item.approval_status === "IN_PROGRESS",
  );

  const completedInstances = instances.filter(
    (item) => item.approval_status !== "IN_PROGRESS",
  );

  const isApprover = currentUser?.roles?.some((role) =>
    ["ADMIN", "HOD"].includes(role.role_code),
  );

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN");
  }

  function statusClass(status) {
    return (status || "unknown").toLowerCase().replaceAll("_", "-");
  }

  function renderInstance(instance) {
    const instanceId = instance.instance_id;
    const isPending = instance.approval_status === "IN_PROGRESS";

    return (
      <article className="approval-card" key={instanceId}>
        <div className="approval-card-top">
          <div>
            <span className="approval-id">INSTANCE #{instanceId}</span>
            <h3>
              {instance.subject_type?.replaceAll("_", " ") ||
                "Approval Submission"}{" "}
              #{instance.subject_id}
            </h3>
          </div>

          <span
            className={`approval-status ${statusClass(instance.approval_status)}`}
          >
            {instance.approval_status?.replaceAll("_", " ") || "Unknown"}
          </span>
        </div>

        <div className="approval-details">
          <div>
            <span>Workflow ID</span>
            <strong>{instance.workflow_id ?? "—"}</strong>
          </div>

          <div>
            <span>Current Step ID</span>
            <strong>{instance.current_step_id ?? "—"}</strong>
          </div>

          <div>
            <span>Submitted By</span>
            <strong>User #{instance.initiated_by ?? "—"}</strong>
          </div>

          <div>
            <span>Started</span>
            <strong>{formatDate(instance.started_at)}</strong>
          </div>
        </div>

        {isPending && isApprover && (
          <div className="approval-action-area">
            <label htmlFor={`comment-${instanceId}`}>Comments (optional)</label>

            <textarea
              id={`comment-${instanceId}`}
              value={comments[instanceId] || ""}
              onChange={(event) =>
                setComments((previous) => ({
                  ...previous,
                  [instanceId]: event.target.value,
                }))
              }
              placeholder="Enter your approval remarks..."
              rows={2}
            />

            <div className="approval-actions">
              <button
                className="approval-approve"
                disabled={actionLoading === instanceId}
                onClick={() => submitAction(instance, "APPROVED")}
              >
                {actionLoading === instanceId ? "Processing..." : "Approve"}
              </button>

              <button
                className="approval-reject"
                disabled={actionLoading === instanceId}
                onClick={() => submitAction(instance, "REJECTED")}
              >
                Reject
              </button>
            </div>
          </div>
        )}

        <div className="approval-card-footer">
          <button
            className="approval-history-button"
            onClick={() => viewHistory(instance)}
          >
            View Approval History →
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="approval-page">
      <div className="approval-page-heading">
        <div>
          <p className="eyebrow">CAMPUS ADMINISTRATION</p>
          <h1>Approval Workflows</h1>
          <p>Review submissions and track multi-level approval progress.</p>
        </div>

        <button
          className="approval-refresh"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && <div className="approval-error">{error}</div>}

      <section className="approval-summary">
        <article>
          <span>Total Instances</span>
          <strong>{instances.length}</strong>
        </article>

        <article>
          <span>Pending Approvals</span>
          <strong>{pendingInstances.length}</strong>
        </article>

        <article>
          <span>Completed / Rejected</span>
          <strong>{completedInstances.length}</strong>
        </article>

        <article>
          <span>Configured Workflows</span>
          <strong>{workflows.length}</strong>
        </article>
      </section>

      <section className="approval-section">
        <div className="approval-section-heading">
          <div>
            <h2>Pending Approvals</h2>
            <p>Submissions currently moving through approval steps.</p>
          </div>
          <span>{pendingInstances.length} pending</span>
        </div>

        {loading ? (
          <div className="approval-empty">Loading approval instances...</div>
        ) : pendingInstances.length === 0 ? (
          <div className="approval-empty">No pending approval instances.</div>
        ) : (
          <div className="approval-list">
            {pendingInstances.map(renderInstance)}
          </div>
        )}
      </section>

      <section className="approval-section">
        <div className="approval-section-heading">
          <div>
            <h2>Approval History</h2>
            <p>Previously completed or rejected approval instances.</p>
          </div>
          <span>{completedInstances.length} records</span>
        </div>

        {!loading && completedInstances.length === 0 ? (
          <div className="approval-empty">
            No completed approval instances yet.
          </div>
        ) : (
          <div className="approval-list">
            {completedInstances.map(renderInstance)}
          </div>
        )}
      </section>

      <section className="approval-section">
        <div className="approval-section-heading">
          <div>
            <h2>Configured Workflows</h2>
            <p>Available workflows and their approval configurations.</p>
          </div>
          <span>{workflows.length} workflows</span>
        </div>

        {loading ? (
          <div className="approval-empty">Loading workflows...</div>
        ) : workflows.length === 0 ? (
          <div className="approval-empty">No workflows found.</div>
        ) : (
          <div className="workflow-list">
            {workflows.map((workflow) => (
              <article className="workflow-card" key={workflow.workflow_id}>
                <div className="workflow-card-heading">
                  <div>
                    <h3>{workflow.workflow_name}</h3>
                    <span>{workflow.module_code}</span>
                  </div>

                  <span
                    className={`approval-status ${
                      workflow.is_active ? "approved" : "rejected"
                    }`}
                  >
                    {workflow.is_active ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>

                <p>{workflow.description || "No description provided."}</p>

                <div className="workflow-steps">
                  {(workflow.steps || workflow.approval_steps || [])
                    .slice()
                    .sort((a, b) => a.step_order - b.step_order)
                    .map((step) => (
                      <div className="workflow-step" key={step.step_id}>
                        <span>{step.step_order}</span>
                        <div>
                          <strong>{step.step_name}</strong>
                          <small>
                            {step.approver_user_id
                              ? `Assigned user #${step.approver_user_id}`
                              : `Role ID ${step.approver_role_id ?? "—"}`}
                          </small>
                        </div>
                      </div>
                    ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedInstance && (
        <div
          className="approval-modal-backdrop"
          onClick={() => setSelectedInstance(null)}
        >
          <section
            className="approval-history-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="approval-modal-heading">
              <div>
                <p className="eyebrow">WORKFLOW AUDIT TRAIL</p>
                <h2>Instance #{selectedInstance.instance_id}</h2>
              </div>

              <button
                onClick={() => setSelectedInstance(null)}
                aria-label="Close history"
              >
                ×
              </button>
            </div>

            {historyLoading ? (
              <p>Loading approval history...</p>
            ) : history.length === 0 ? (
              <p>No approval actions have been recorded yet.</p>
            ) : (
              <div className="approval-history-list">
                {history.map((item) => (
                  <article key={item.action_id}>
                    <div>
                      <strong>{item.action_type?.replaceAll("_", " ")}</strong>
                      <span>{formatDate(item.action_at)}</span>
                    </div>
                    <p>Approver: User #{item.acted_by}</p>
                    {item.comments && <p>{item.comments}</p>}
                    <small>Step ID: {item.step_id}</small>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default ApprovalWorkflowsPage;
