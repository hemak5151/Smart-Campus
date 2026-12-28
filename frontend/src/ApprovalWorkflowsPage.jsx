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

function formatDetailLabel(label) {
  return String(label ?? "")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDetailValue(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    return value.map(formatDetailValue).join(", ");
  }

  if (typeof value === "object") {
    return Object.entries(value)
      .map(
        ([key, val]) => `${formatDetailLabel(key)}: ${formatDetailValue(val)}`,
      )
      .join(" | ");
  }

  return String(value);
}

function getDetailEntries(details) {
  if (!details) return [];

  if (Array.isArray(details)) {
    return details.map((item, index) => {
      if (item && typeof item === "object") {
        const label =
          item.label ??
          item.name ??
          item.key ??
          item.title ??
          item.field ??
          `Detail ${index + 1}`;

        let value;

        if (Object.prototype.hasOwnProperty.call(item, "value")) {
          value = item.value;
        } else if (Object.prototype.hasOwnProperty.call(item, "content")) {
          value = item.content;
        } else if (Object.prototype.hasOwnProperty.call(item, "text")) {
          value = item.text;
        } else if (Object.prototype.hasOwnProperty.call(item, "description")) {
          value = item.description;
        } else {
          const remaining = Object.entries(item).filter(
            ([key]) =>
              !["label", "name", "key", "title", "field"].includes(key),
          );

          value = Object.fromEntries(remaining);
        }

        return [label, value];
      }

      return [`Detail ${index + 1}`, item];
    });
  }

  if (typeof details === "object") {
    return Object.entries(details);
  }

  return [["Details", details]];
}

function getDetailValue(details, possibleKeys) {
  if (!details) return "";

  const entries = getDetailEntries(details);

  for (const possibleKey of possibleKeys) {
    const match = entries.find(([key]) => {
      const normalizedKey = String(key)
        .toLowerCase()
        .replaceAll("_", " ")
        .trim();

      const normalizedPossibleKey = possibleKey
        .toLowerCase()
        .replaceAll("_", " ")
        .trim();

      return normalizedKey === normalizedPossibleKey;
    });

    if (match && match[1] !== null && match[1] !== undefined) {
      const value = match[1];

      if (typeof value !== "object") {
        return String(value);
      }
    }
  }

  return "";
}

function ApprovalWorkflowsPage({ token }) {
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
    setError("");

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
      setError(err.message || "Unable to load approval history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function submitAction(instance, actionType) {
    const instanceId = instance.instance_id;

    if (actionLoading !== null) return;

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

      setInstances((previous) =>
        previous.map((item) =>
          item.instance_id === instanceId
            ? {
                ...item,
                approval_status: data.approval_status ?? item.approval_status,
                current_step_id: data.current_step_id ?? item.current_step_id,
                can_act: false,
              }
            : item,
        ),
      );

      setComments((previous) => ({
        ...previous,
        [instanceId]: "",
      }));

      await loadData();

      if (selectedInstance?.instance_id === instanceId) {
        await viewHistory({ instance_id: instanceId });
      }
    } catch (err) {
      setError(err.message || "Unable to submit approval action.");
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

    const detailEntries = getDetailEntries(instance.subject_details);

    const subjectTitle =
      getDetailValue(instance.subject_details, [
        "subject",
        "title",
        "item",
        "item_name",
        "item name",
        "event",
        "event_name",
        "event name",
      ]) ||
      `${instance.subject_type?.replaceAll("_", " ") || "Approval Submission"} #${instance.subject_id}`;

    const submittedBy =
      instance.initiated_by_name || `User #${instance.initiated_by ?? "—"}`;

    return (
      <article className="approval-card" key={instanceId}>
        <div className="approval-card-top">
          <div>
            <span className="approval-id">INSTANCE #{instanceId}</span>

            <h3>{subjectTitle}</h3>

            <p>
              {instance.subject_type?.replaceAll("_", " ") || "Submission"} #
              {instance.subject_id}
            </p>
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
            <strong>{submittedBy}</strong>
          </div>

          <div>
            <span>Started</span>
            <strong>{formatDate(instance.started_at)}</strong>
          </div>
        </div>

        {detailEntries.length > 0 && (
          <div className="approval-subject-details">
            <h4>Submission Details</h4>

            <div className="approval-details">
              {detailEntries.map(([label, value], index) => (
                <div
                  key={`${label}-${index}`}
                  className={
                    /description|reason|justification|purpose|remarks/i.test(
                      String(label),
                    )
                      ? "approval-detail-full"
                      : ""
                  }
                >
                  <span>{formatDetailLabel(label)}</span>
                  <strong>{formatDetailValue(value)}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {isPending && instance.can_act === true && (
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
              disabled={actionLoading !== null}
            />

            <div className="approval-actions">
              <button
                type="button"
                className="approval-approve"
                disabled={actionLoading !== null}
                onClick={() => submitAction(instance, "APPROVED")}
              >
                {actionLoading === instanceId ? "Processing..." : "Approve"}
              </button>

              <button
                type="button"
                className="approval-reject"
                disabled={actionLoading !== null}
                onClick={() => submitAction(instance, "REJECTED")}
              >
                {actionLoading === instanceId ? "Processing..." : "Reject"}
              </button>
            </div>
          </div>
        )}

        <div className="approval-card-footer">
          <button
            type="button"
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
          type="button"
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

        {loading ? (
          <div className="approval-empty">Loading approval history...</div>
        ) : completedInstances.length === 0 ? (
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
                type="button"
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
