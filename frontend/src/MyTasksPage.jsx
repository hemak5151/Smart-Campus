
import { useCallback, useEffect, useState } from "react";
import "./MyTasksPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const TASK_TYPES = [
  {
    key: "COMPLAINT",
    label: "Maintenance Complaint",
    endpoint: "complaints",
    idField: "complaint_id",
    titleField: "subject",
    descriptionField: "description",
    detailFields: [
      ["Category", "category"],
      ["Location", "location"],
    ],
    activeStatus: "IN_PROGRESS",
    completionStatus: "RESOLVED",
    completionLabel: "Mark Resolved",
    statuses: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
  },
  {
    key: "STAFF_REQUEST",
    label: "Staff Request",
    endpoint: "requests",
    idField: "request_id",
    titleField: "subject",
    descriptionField: "description",
    detailFields: [["Category", "category"]],
    activeStatus: null,
    completionStatus: "COMPLETED",
    completionLabel: "Mark Completed",
    statuses: ["PENDING", "APPROVED", "REJECTED", "COMPLETED"],
  },
  {
    key: "REQUISITION",
    label: "Resource Requisition",
    endpoint: "requisitions",
    idField: "requisition_id",
    titleField: "item_name",
    descriptionField: "justification",
    detailFields: [
      ["Category", "category"],
      ["Quantity", "quantity"],
      ["Estimated Cost", "estimated_cost"],
    ],
    activeStatus: null,
    completionStatus: "COMPLETED",
    completionLabel: "Mark Completed",
    statuses: ["PENDING", "APPROVED", "REJECTED", "COMPLETED"],
  },
  {
    key: "EVENT",
    label: "Event Approval",
    endpoint: "events",
    idField: "event_id",
    titleField: "event_name",
    descriptionField: "description",
    detailFields: [
      ["Type", "event_type"],
      ["Venue", "venue"],
      ["Start", "start_datetime"],
      ["End", "end_datetime"],
    ],
    activeStatus: null,
    completionStatus: "COMPLETED",
    completionLabel: "Mark Completed",
    statuses: ["PENDING", "APPROVED", "REJECTED", "COMPLETED"],
  },
];

function MyTasksPage({ token }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [savingId, setSavingId] = useState(null);
  const [remarks, setRemarks] = useState({});

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all(
        TASK_TYPES.map(async (type) => {
          const response = await fetch(
            `${API_BASE}/${type.endpoint}/my-tasks`,
            { headers },
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(
              `${type.label}: ${data.detail || "Unable to load tasks."}`,
            );
          }

          return data.map((task) => ({
            ...task,
            taskType: type.key,
            taskLabel: type.label,
            taskEndpoint: type.endpoint,
            taskId: task[type.idField],
            displayTitle: task[type.titleField],
            displayDescription: task[type.descriptionField],
            displayDetails: type.detailFields,
            completionStatus: type.completionStatus,
            completionLabel: type.completionLabel,
            activeStatus: type.activeStatus,
          }));
        }),
      );

      setTasks(results.flat());
    } catch (err) {
      setError(err.message || "Unable to load assigned tasks.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function updateTaskStatus(task, newStatus) {
    const key = `${task.taskType}-${task.taskId}`;
    setSavingId(key);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/${task.taskEndpoint}/my-tasks/${task.taskId}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            status: newStatus,
            remarks: remarks[key] ?? task.remarks ?? "",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update task.");
      }

      await loadTasks();
    } catch (err) {
      setError(err.message || "Unable to update task.");
    } finally {
      setSavingId(null);
    }
  }

  const filteredTasks =
    filter === "ALL"
      ? tasks
      : tasks.filter((task) => task.status === filter);

  const inProgressCount = tasks.filter(
    (task) => task.status === "IN_PROGRESS",
  ).length;

  const resolvedCount = tasks.filter(
    (task) => ["RESOLVED", "COMPLETED"].includes(task.status),
  ).length;

  function formatValue(value) {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    if (
      typeof value === "string" &&
      (value.includes("T") || value.endsWith("Z"))
    ) {
      const date = new Date(value);

      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleString("en-IN");
      }
    }

    return String(value);
  }

  return (
    <div className="my-tasks-page">
      <div className="my-tasks-heading">
        <div>
          <p className="eyebrow">STAFF WORKSPACE</p>
          <h1>My Tasks</h1>
          <p>View and manage all tasks assigned to you.</p>
        </div>

        <button
          className="tasks-refresh-button"
          onClick={loadTasks}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <section className="my-tasks-stats">
        <article className="my-task-stat">
          <span>Total Assigned</span>
          <strong>{tasks.length}</strong>
        </article>

        <article className="my-task-stat">
          <span>In Progress</span>
          <strong>{inProgressCount}</strong>
        </article>

        <article className="my-task-stat">
          <span>Completed / Resolved</span>
          <strong>{resolvedCount}</strong>
        </article>
      </section>

      <div className="my-tasks-toolbar">
        <h2>Assigned Tasks</h2>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter tasks by status"
        >
          <option value="ALL">All Tasks</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="COMPLETED">Completed</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      {error && <div className="tasks-error">{error}</div>}

      {loading ? (
        <div className="tasks-message">Loading your assigned tasks...</div>
      ) : filteredTasks.length === 0 ? (
        <div className="tasks-empty">
          <div className="tasks-empty-icon">✓</div>
          <h3>No tasks found</h3>
          <p>
            {tasks.length === 0
              ? "You currently have no assigned tasks."
              : "There are no tasks matching this status filter."}
          </p>
        </div>
      ) : (
        <div className="my-tasks-list">
          {filteredTasks.map((task) => {
            const key = `${task.taskType}-${task.taskId}`;
            const isSaving = savingId === key;

            const canStart =
              task.taskType === "COMPLAINT" &&
              task.status === "OPEN";

            const canComplete =
              task.status === "APPROVED" &&
              task.completionStatus === "COMPLETED";

            const canResolve =
              task.taskType === "COMPLAINT" &&
              task.status === "IN_PROGRESS";

            return (
              <article className="my-task-card" key={key}>
                <div className="my-task-card-top">
                  <div>
                    <span className="my-task-id">
                      {task.taskLabel} #{task.taskId}
                    </span>
                    <h3>{task.displayTitle}</h3>
                  </div>

                  <span
                    className={`task-status status-${task.status.toLowerCase()}`}
                  >
                    {task.status.replace("_", " ")}
                  </span>
                </div>

                <div className="my-task-details">
                  {task.displayDetails.map(([label, field]) => (
                    <div key={field}>
                      <span>{label}</span>
                      <strong>{formatValue(task[field])}</strong>
                    </div>
                  ))}

                  <div>
                    <span>Created</span>
                    <strong>
                      {task.created_at
                        ? new Date(task.created_at).toLocaleDateString("en-IN")
                        : "—"}
                    </strong>
                  </div>
                </div>

                <p className="my-task-description">
                  {task.displayDescription}
                </p>

                {(canStart || canResolve || canComplete) && (
                  <div className="my-task-actions">
                    <input
                      type="text"
                      placeholder="Add remarks (optional)"
                      value={remarks[key] ?? task.remarks ?? ""}
                      onChange={(event) =>
                        setRemarks((previous) => ({
                          ...previous,
                          [key]: event.target.value,
                        }))
                      }
                    />

                    {(canStart || canResolve || canComplete) && (
                      <button
                        onClick={() =>
                          updateTaskStatus(
                            task,
                            canStart
                              ? "IN_PROGRESS"
                              : canResolve
                                ? "RESOLVED"
                                : task.completionStatus,
                          )
                        }
                        disabled={isSaving}
                      >
                        {isSaving
                          ? "Updating..."
                          : canStart
                            ? "Start Task"
                            : canResolve
                              ? "Mark Resolved"
                              : task.completionLabel}
                      </button>
                    )}
                  </div>
                )}

                {task.status === "RESOLVED" && (
                  <span className="task-awaiting-close">
                    Awaiting closure
                  </span>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyTasksPage;
