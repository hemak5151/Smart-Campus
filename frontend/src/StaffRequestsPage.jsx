import { useCallback, useEffect, useMemo, useState } from "react";
import "./OperationsPages.css";

const API = "http://127.0.0.1:8000/api/v1";

const CATEGORIES = [
  "LEAVE",
  "RESOURCE",
  "ADMINISTRATIVE",
  "IT_SUPPORT",
  "OTHER",
];

const INITIAL_FORM = {
  category: "ADMINISTRATIVE",
  subject: "",
  description: "",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function statusClass(status) {
  return String(status || "unknown")
    .toLowerCase()
    .replaceAll(" ", "-");
}

function StatCard({ label, value, tone, caption }) {
  return (
    <div className={`op-stat-card ${tone || ""}`}>
      <span className="op-stat-label">{label}</span>
      <strong className="op-stat-value">{value}</strong>
      <span className="op-stat-caption">{caption}</span>
    </div>
  );
}

export default function StaffRequestsPage({ token, canReview }) {
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const apiRequest = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string" ? data.detail : "Request failed.",
        );
      }

      return data;
    },
    [token],
  );

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(canReview ? "/requests/all" : "/requests/");

      setRequests(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message || "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  }, [apiRequest, canReview]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setMessage("");

    setSubmitting(true);

    try {
      await apiRequest("/requests/", {
        method: "POST",
        body: JSON.stringify({
          category: form.category,
          subject: form.subject.trim(),
          description: form.description.trim(),
        }),
      });

      setMessage("Request submitted successfully.");
      setForm(INITIAL_FORM);
      await loadRequests();
    } catch (err) {
      setError(err.message || "Unable to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    const normalized = requests.map((item) =>
      String(item.status || "").toUpperCase(),
    );

    return {
      total: requests.length,
      pending: normalized.filter((status) => status === "PENDING").length,
      inProgress: normalized.filter(
        (status) => status === "IN_PROGRESS" || status === "IN PROGRESS",
      ).length,
      completed: normalized.filter((status) =>
        ["COMPLETED", "APPROVED", "REJECTED", "CLOSED"].includes(status),
      ).length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((item) => {
      const normalizedStatus = String(item.status || "").toUpperCase();
      const matchesStatus =
        statusFilter === "ALL" || normalizedStatus === statusFilter;
      const matchesCategory =
        categoryFilter === "ALL" || item.category === categoryFilter;

      const searchable = [
        item.subject,
        item.description,
        item.category,
        item.remarks,
        item.user_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        matchesCategory &&
        (!query || searchable.includes(query))
      );
    });
  }, [requests, search, statusFilter, categoryFilter]);

  return (
    <section className="operations-page staff-operations">
      <header className="op-page-header">
        <div>
          <span className="op-eyebrow">
            {canReview ? "CAMPUS OPERATIONS / REVIEW" : "MY WORKSPACE"}
          </span>
          <h1>{canReview ? "Staff Requests" : "My Requests"}</h1>
          <p>
            {canReview
              ? "Monitor faculty and staff requests and follow their review progress."
              : "Submit a request and keep track of its progress."}
          </p>
        </div>

        <button
          type="button"
          className="op-button op-button-secondary"
          onClick={loadRequests}
          disabled={loading}
        >
          <span aria-hidden="true">↻</span>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="op-alert op-alert-error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="op-alert op-alert-success" role="status">
          {message}
        </div>
      )}

      <div className="op-stats-grid">
        <StatCard
          label="Total requests"
          value={counts.total}
          tone="op-stat-blue"
          caption="Requests in this view"
        />
        <StatCard
          label="Pending"
          value={counts.pending}
          tone="op-stat-amber"
          caption="Awaiting review"
        />
        <StatCard
          label="In progress"
          value={counts.inProgress}
          tone="op-stat-purple"
          caption="Being processed"
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          tone="op-stat-green"
          caption="Closed or decided"
        />
      </div>

      {!canReview && (
        <section className="op-panel">
          <div className="op-panel-heading">
            <div>
              <span className="op-section-kicker">NEW SUBMISSION</span>
              <h2>Submit a request</h2>
              <p>Tell the administration what assistance you need.</p>
            </div>
            <span className="op-heading-icon" aria-hidden="true">
              +
            </span>
          </div>

          <form className="op-form-grid" onSubmit={submitRequest}>
            <label className="op-field">
              <span>Request category</span>
              <select
                value={form.category}
                onChange={(e) => updateForm("category", e.target.value)}
                disabled={submitting}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="op-field">
              <span>Subject</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={form.subject}
                onChange={(e) => updateForm("subject", e.target.value)}
                placeholder="Enter a short request subject"
                disabled={submitting}
              />
            </label>

            <label className="op-field op-field-full">
              <span>Description</span>
              <textarea
                required
                minLength={5}
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                placeholder="Describe your request and include relevant details..."
                rows={4}
                disabled={submitting}
              />
            </label>

            <div className="op-form-footer">
              <span className="op-muted">
                You can track the request status in your request history.
              </span>
              <button
                type="submit"
                className="op-button op-button-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit request"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="op-panel">
        <div className="op-list-header">
          <div>
            <span className="op-section-kicker">REQUEST REGISTER</span>
            <h2>{canReview ? "All staff requests" : "Request history"}</h2>
            <p>
              Showing {filteredRequests.length} of {requests.length} requests
            </p>
          </div>
        </div>

        <div className="op-toolbar op-toolbar-multi">
          <label className="op-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search subject, description or requester..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <select
            className="op-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter requests by status"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <select
            className="op-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter requests by category"
          >
            <option value="ALL">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="op-empty-state">Loading requests...</div>
        ) : filteredRequests.length === 0 ? (
          <div className="op-empty-state">
            <span className="op-empty-icon" aria-hidden="true">
              ▤
            </span>
            <strong>No requests found</strong>
            <p>
              {requests.length
                ? "Try changing your search or filters."
                : "Requests submitted from this account will appear here."}
            </p>
          </div>
        ) : (
          <div className="op-record-grid">
            {filteredRequests.map((item) => (
              <article className="op-record-card" key={item.request_id}>
                <div className="op-record-topline">
                  <span className="op-record-category">
                    {String(item.category || "OTHER").replaceAll("_", " ")}
                  </span>
                  <span
                    className={`op-status status-${statusClass(item.status)}`}
                  >
                    {item.status || "Unknown"}
                  </span>
                </div>

                <h3>{item.subject || "Untitled request"}</h3>
                <p className="op-record-description">
                  {item.description || "No description provided."}
                </p>

                <div className="op-record-meta">
                  <div>
                    <span className="op-meta-icon" aria-hidden="true">
                      ◷
                    </span>
                    <span>Submitted {formatDate(item.created_at)}</span>
                  </div>
                  {canReview && (
                    <div>
                      <span className="op-meta-icon" aria-hidden="true">
                        #
                      </span>
                      <span>Requester ID: {item.user_id ?? "—"}</span>
                    </div>
                  )}
                </div>

                <details className="op-record-details">
                  <summary>View request details</summary>
                  <div className="op-detail-grid">
                    <div>
                      <span>Category</span>
                      <strong>
                        {String(item.category || "—").replaceAll("_", " ")}
                      </strong>
                    </div>
                    <div>
                      <span>Submitted</span>
                      <strong>{formatDate(item.created_at)}</strong>
                    </div>
                    <div className="op-detail-full">
                      <span>Description</span>
                      <strong>{item.description || "—"}</strong>
                    </div>
                    <div className="op-detail-full">
                      <span>Remarks</span>
                      <strong>{item.remarks || "No remarks available."}</strong>
                    </div>
                  </div>
                </details>

                {item.remarks && (
                  <div className="op-remarks">
                    <span>Latest remarks</span>
                    <p>{item.remarks}</p>
                  </div>
                )}

                {canReview && item.status === "PENDING" && (
                  <div className="op-card-note op-card-note-info">
                    Review this request in Approval Workflows.
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
