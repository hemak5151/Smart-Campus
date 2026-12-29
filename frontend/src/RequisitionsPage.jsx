import { useCallback, useEffect, useMemo, useState } from "react";
import "./OperationsPages.css";

const API = "http://127.0.0.1:8000/api/v1";

const INITIAL_FORM = {
  category: "EQUIPMENT",
  item_name: "",
  quantity: 1,
  estimated_cost: "",
  justification: "",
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

export default function RequisitionsPage({ token, canReview }) {
  const [requisitions, setRequisitions] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [remarks, setRemarks] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const request = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API}${path}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "The request could not be completed.",
        );
      }

      return data;
    },
    [token],
  );

  const loadRequisitions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request(
        canReview ? "/requisitions/all" : "/requisitions/",
      );
      setRequisitions(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message || "Unable to load requisitions.");
    } finally {
      setLoading(false);
    }
  }, [request, canReview]);

  useEffect(() => {
    loadRequisitions();
  }, [loadRequisitions]);

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const submitRequisition = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setSuccess("");

    if (Number(form.quantity) < 1) {
      setError("Quantity must be at least 1.");
      return;
    }

    if (form.estimated_cost !== "" && Number(form.estimated_cost) < 0) {
      setError("Estimated cost cannot be negative.");
      return;
    }

    setSubmitting(true);

    try {
      await request("/requisitions/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
          estimated_cost:
            form.estimated_cost === "" ? null : Number(form.estimated_cost),
        }),
      });

      setSuccess("Requisition submitted successfully.");
      setForm(INITIAL_FORM);
      await loadRequisitions();
    } catch (err) {
      setError(err.message || "Unable to submit requisition.");
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    if (updatingId !== null) return;

    setError("");
    setSuccess("");
    setUpdatingId(id);

    try {
      await request(`/requisitions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          remarks: remarks[id]?.trim() || null,
        }),
      });

      setSuccess(`Requisition ${status.toLowerCase()} successfully.`);
      setRemarks((previous) => ({ ...previous, [id]: "" }));
      await loadRequisitions();
    } catch (err) {
      setError(err.message || "Unable to update requisition.");
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = useMemo(() => {
    const count = (status) =>
      requisitions.filter(
        (item) => String(item.status || "").toUpperCase() === status,
      ).length;

    return {
      total: requisitions.length,
      pending: count("PENDING"),
      approved: count("APPROVED"),
      rejected: count("REJECTED"),
    };
  }, [requisitions]);

  const filteredRequisitions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requisitions.filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        String(item.status || "").toUpperCase() === statusFilter;

      const searchable = [
        item.item_name,
        item.category,
        item.justification,
        item.user_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!query || searchable.includes(query));
    });
  }, [requisitions, search, statusFilter]);

  const formatCost = (value) =>
    value == null
      ? "Not specified"
      : `₹${Number(value).toLocaleString("en-IN")}`;

  return (
    <section className="operations-page requisitions-operations">
      <header className="op-page-header">
        <div>
          <span className="op-eyebrow">
            {canReview ? "CAMPUS OPERATIONS / REVIEW" : "CAMPUS OPERATIONS"}
          </span>
          <h1>Purchase &amp; Resource Requisitions</h1>
          <p>
            {canReview
              ? "Review institutional purchase and resource requirements."
              : "Request the equipment, supplies and resources you need."}
          </p>
        </div>

        <button
          type="button"
          className="op-button op-button-secondary"
          onClick={loadRequisitions}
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
      {success && (
        <div className="op-alert op-alert-success" role="status">
          {success}
        </div>
      )}

      <div className="op-stats-grid">
        <StatCard
          label="Total requisitions"
          value={counts.total}
          tone="op-stat-blue"
          caption="Requests in this view"
        />
        <StatCard
          label="Pending approval"
          value={counts.pending}
          tone="op-stat-amber"
          caption="Awaiting a decision"
        />
        <StatCard
          label="Approved"
          value={counts.approved}
          tone="op-stat-green"
          caption="Approved requests"
        />
        <StatCard
          label="Rejected"
          value={counts.rejected}
          tone="op-stat-red"
          caption="Not approved"
        />
      </div>

      {!canReview && (
        <section className="op-panel">
          <div className="op-panel-heading">
            <div>
              <span className="op-section-kicker">NEW SUBMISSION</span>
              <h2>Submit a requisition</h2>
              <p>Describe the resource you need and why it is required.</p>
            </div>
            <span className="op-heading-icon" aria-hidden="true">
              +
            </span>
          </div>

          <form className="op-form-grid" onSubmit={submitRequisition}>
            <label className="op-field">
              <span>Category</span>
              <select
                name="category"
                value={form.category}
                onChange={(e) => updateForm("category", e.target.value)}
                disabled={submitting}
              >
                <option value="EQUIPMENT">Equipment</option>
                <option value="STATIONERY">Stationery</option>
                <option value="SOFTWARE">Software</option>
                <option value="FURNITURE">Furniture</option>
                <option value="LABORATORY">Laboratory resource</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="op-field">
              <span>Item name</span>
              <input
                name="item_name"
                value={form.item_name}
                onChange={(e) => updateForm("item_name", e.target.value)}
                placeholder="e.g. Laboratory monitor"
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>Quantity</span>
              <input
                type="number"
                name="quantity"
                min="1"
                value={form.quantity}
                onChange={(e) => updateForm("quantity", e.target.value)}
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>Estimated cost (₹)</span>
              <input
                type="number"
                name="estimated_cost"
                min="0"
                step="0.01"
                value={form.estimated_cost}
                onChange={(e) => updateForm("estimated_cost", e.target.value)}
                placeholder="Optional"
                disabled={submitting}
              />
            </label>

            <label className="op-field op-field-full">
              <span>Justification</span>
              <textarea
                name="justification"
                value={form.justification}
                onChange={(e) => updateForm("justification", e.target.value)}
                placeholder="Explain why this resource is required..."
                rows={3}
                required
                disabled={submitting}
              />
            </label>

            <div className="op-form-footer">
              <span className="op-muted">
                Your requisition will be available in your request history.
              </span>
              <button
                type="submit"
                className="op-button op-button-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit requisition"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="op-panel">
        <div className="op-list-header">
          <div>
            <span className="op-section-kicker">RESOURCE REGISTER</span>
            <h2>{canReview ? "All requisitions" : "My requisitions"}</h2>
            <p>
              Showing {filteredRequisitions.length} of {requisitions.length}{" "}
              requisitions
            </p>
          </div>
        </div>

        <div className="op-toolbar">
          <label className="op-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search item, category or justification..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <select
            className="op-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter requisitions by status"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        {loading ? (
          <div className="op-empty-state">Loading requisitions...</div>
        ) : filteredRequisitions.length === 0 ? (
          <div className="op-empty-state">
            <span className="op-empty-icon" aria-hidden="true">
              ▤
            </span>
            <strong>No requisitions found</strong>
            <p>
              {requisitions.length
                ? "Try changing your search or status filter."
                : "Submitted requisitions will appear here."}
            </p>
          </div>
        ) : (
          <div className="op-record-grid">
            {filteredRequisitions.map((item) => (
              <article className="op-record-card" key={item.requisition_id}>
                <div className="op-record-topline">
                  <span className="op-record-category">
                    {String(item.category || "RESOURCE").replaceAll("_", " ")}
                  </span>
                  <span
                    className={`op-status status-${statusClass(item.status)}`}
                  >
                    {item.status || "Unknown"}
                  </span>
                </div>

                <h3>{item.item_name || "Unnamed item"}</h3>
                <p className="op-record-description">
                  {item.justification || "No justification provided."}
                </p>

                <div className="op-requisition-highlights">
                  <div>
                    <span>Quantity</span>
                    <strong>{item.quantity ?? "—"}</strong>
                  </div>
                  <div>
                    <span>Estimated cost</span>
                    <strong>{formatCost(item.estimated_cost)}</strong>
                  </div>
                </div>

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
                  <summary>View requisition details</summary>
                  <div className="op-detail-grid">
                    <div>
                      <span>Category</span>
                      <strong>{item.category || "—"}</strong>
                    </div>
                    <div>
                      <span>Quantity</span>
                      <strong>{item.quantity ?? "—"}</strong>
                    </div>
                    <div>
                      <span>Estimated cost</span>
                      <strong>{formatCost(item.estimated_cost)}</strong>
                    </div>
                    <div>
                      <span>Submitted</span>
                      <strong>{formatDate(item.created_at)}</strong>
                    </div>
                  </div>
                </details>

                {canReview && item.status === "PENDING" && (
                  <div className="op-review-area">
                    <label className="op-field">
                      <span>Review remarks (optional)</span>
                      <textarea
                        rows={2}
                        placeholder="Add remarks for this decision..."
                        value={remarks[item.requisition_id] || ""}
                        onChange={(e) =>
                          setRemarks((previous) => ({
                            ...previous,
                            [item.requisition_id]: e.target.value,
                          }))
                        }
                        disabled={updatingId !== null}
                      />
                    </label>
                    <div className="op-review-actions">
                      <button
                        type="button"
                        className="op-button op-button-success"
                        disabled={updatingId !== null}
                        onClick={() =>
                          updateStatus(item.requisition_id, "APPROVED")
                        }
                      >
                        {updatingId === item.requisition_id
                          ? "Updating..."
                          : "Approve requisition"}
                      </button>
                      <button
                        type="button"
                        className="op-button op-button-danger"
                        disabled={updatingId !== null}
                        onClick={() =>
                          updateStatus(item.requisition_id, "REJECTED")
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {canReview && item.status === "APPROVED" && (
                  <div className="op-card-note">
                    Awaiting assigned staff completion
                  </div>
                )}
                {canReview &&
                  ["REJECTED", "COMPLETED"].includes(item.status) && (
                    <div className="op-card-note">
                      This review action is complete.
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
