import { useCallback, useEffect, useState } from "react";
import "./MyTasksPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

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
      const response = await fetch(`${API_BASE}/complaints/my-tasks`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load assigned tasks.");
      }

      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function updateTaskStatus(task, newStatus) {
    setSavingId(task.complaint_id);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/complaints/my-tasks/${task.complaint_id}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            status: newStatus,
            remarks: remarks[task.complaint_id] ?? task.remarks ?? "",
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
    filter === "ALL" ? tasks : tasks.filter((task) => task.status === filter);

  const inProgressCount = tasks.filter(
    (task) => task.status === "IN_PROGRESS",
  ).length;

  const resolvedCount = tasks.filter(
    (task) => task.status === "RESOLVED",
  ).length;

  return (
    <div className="my-tasks-page">
      <div className="my-tasks-heading">
        <div>
          <p className="eyebrow">STAFF WORKSPACE</p>
          <h1>My Tasks</h1>
          <p>View and manage maintenance tasks assigned to you.</p>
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
          <span>Resolved</span>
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
              ? "You currently have no maintenance tasks assigned."
              : "There are no tasks matching this status filter."}
          </p>
        </div>
      ) : (
        <div className="my-tasks-list">
          {filteredTasks.map((task) => (
            <article className="my-task-card" key={task.complaint_id}>
              <div className="my-task-card-top">
                <div>
                  <span className="my-task-id">TASK #{task.complaint_id}</span>
                  <h3>{task.subject}</h3>
                </div>

                <span
                  className={`task-status status-${task.status.toLowerCase()}`}
                >
                  {task.status.replace("_", " ")}
                </span>
              </div>

              <div className="my-task-details">
                <div>
                  <span>Category</span>
                  <strong>{task.category}</strong>
                </div>

                <div>
                  <span>Location</span>
                  <strong>{task.location}</strong>
                </div>

                <div>
                  <span>Assigned / Created</span>
                  <strong>
                    {task.created_at
                      ? new Date(task.created_at).toLocaleDateString("en-IN")
                      : "—"}
                  </strong>
                </div>
              </div>

              <p className="my-task-description">{task.description}</p>

              {task.status !== "CLOSED" && (
                <div className="my-task-actions">
                  <input
                    type="text"
                    placeholder="Add remarks (optional)"
                    value={remarks[task.complaint_id] ?? task.remarks ?? ""}
                    onChange={(event) =>
                      setRemarks((previous) => ({
                        ...previous,
                        [task.complaint_id]: event.target.value,
                      }))
                    }
                  />

                  {task.status === "OPEN" && (
                    <button
                      onClick={() => updateTaskStatus(task, "IN_PROGRESS")}
                      disabled={savingId === task.complaint_id}
                    >
                      {savingId === task.complaint_id
                        ? "Updating..."
                        : "Start Task"}
                    </button>
                  )}

                  {task.status === "IN_PROGRESS" && (
                    <button
                      onClick={() => updateTaskStatus(task, "RESOLVED")}
                      disabled={savingId === task.complaint_id}
                    >
                      {savingId === task.complaint_id
                        ? "Updating..."
                        : "Mark Resolved"}
                    </button>
                  )}

                  {task.status === "RESOLVED" && (
                    <span className="task-awaiting-close">
                      Awaiting closure
                    </span>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTasksPage;
