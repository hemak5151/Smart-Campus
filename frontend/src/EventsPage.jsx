import { useCallback, useEffect, useMemo, useState } from "react";
import "./OperationsPages.css";

const API = "http://127.0.0.1:8000/api/v1";

const INITIAL_FORM = {
  event_name: "",
  event_type: "SEMINAR",
  description: "",
  venue: "",
  start_datetime: "",
  end_datetime: "",
  expected_attendees: 1,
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

export default function EventsPage({ token, canReview }) {
  const [events, setEvents] = useState([]);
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

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request(canReview ? "/events/all" : "/events/");
      setEvents(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message || "Unable to load events.");
    } finally {
      setLoading(false);
    }
  }, [request, canReview]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const updateForm = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const submitEvent = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setSuccess("");

    if (
      !form.start_datetime ||
      !form.end_datetime ||
      new Date(form.end_datetime) <= new Date(form.start_datetime)
    ) {
      setError(
        "Event end date and time must be after the start date and time.",
      );
      return;
    }

    setSubmitting(true);

    try {
      await request("/events/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          expected_attendees: Number(form.expected_attendees),
          start_datetime: new Date(form.start_datetime).toISOString(),
          end_datetime: new Date(form.end_datetime).toISOString(),
        }),
      });

      setSuccess("Event submitted successfully.");
      setForm(INITIAL_FORM);
      await loadEvents();
    } catch (err) {
      setError(err.message || "Unable to submit event.");
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (eventId, status) => {
    if (updatingId !== null) return;

    setError("");
    setSuccess("");
    setUpdatingId(eventId);

    try {
      await request(`/events/${eventId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          remarks: remarks[eventId]?.trim() || null,
        }),
      });

      setSuccess(`Event ${status.toLowerCase()} successfully.`);
      setRemarks((previous) => ({ ...previous, [eventId]: "" }));
      await loadEvents();
    } catch (err) {
      setError(err.message || "Unable to update event status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = useMemo(() => {
    const count = (status) =>
      events.filter(
        (item) => String(item.status || "").toUpperCase() === status,
      ).length;

    return {
      total: events.length,
      pending: count("PENDING"),
      approved: count("APPROVED"),
      rejected: count("REJECTED"),
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return events.filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        String(item.status || "").toUpperCase() === statusFilter;

      const searchable = [
        item.event_name,
        item.event_type,
        item.venue,
        item.description,
        item.user_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!query || searchable.includes(query));
    });
  }, [events, search, statusFilter]);

  return (
    <section className="operations-page events-operations">
      <header className="op-page-header">
        <div>
          <span className="op-eyebrow">
            {canReview ? "CAMPUS OPERATIONS / REVIEW" : "CAMPUS OPERATIONS"}
          </span>
          <h1>Event &amp; Activity Approvals</h1>
          <p>
            {canReview
              ? "Review event proposals and monitor their approval status."
              : "Create campus events and follow their approval progress."}
          </p>
        </div>

        <button
          type="button"
          className="op-button op-button-secondary"
          onClick={loadEvents}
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
          label="Total events"
          value={counts.total}
          tone="op-stat-blue"
          caption="Events in this view"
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
          caption="Approved proposals"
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
              <h2>Submit an event</h2>
              <p>Provide the event details for review.</p>
            </div>
            <span className="op-heading-icon" aria-hidden="true">
              +
            </span>
          </div>

          <form className="op-form-grid" onSubmit={submitEvent}>
            <label className="op-field">
              <span>Event name</span>
              <input
                name="event_name"
                value={form.event_name}
                onChange={(e) => updateForm("event_name", e.target.value)}
                placeholder="e.g. Annual Technical Symposium"
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>Event type</span>
              <select
                name="event_type"
                value={form.event_type}
                onChange={(e) => updateForm("event_type", e.target.value)}
                disabled={submitting}
              >
                <option value="SEMINAR">Seminar</option>
                <option value="WORKSHOP">Workshop</option>
                <option value="CULTURAL">Cultural</option>
                <option value="SPORTS">Sports</option>
                <option value="TECHNICAL">Technical</option>
                <option value="FEST">Fest</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="op-field">
              <span>Venue</span>
              <input
                name="venue"
                value={form.venue}
                onChange={(e) => updateForm("venue", e.target.value)}
                placeholder="Enter event venue"
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>Expected attendees</span>
              <input
                type="number"
                name="expected_attendees"
                min="1"
                value={form.expected_attendees}
                onChange={(e) =>
                  updateForm("expected_attendees", e.target.value)
                }
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>Start date and time</span>
              <input
                type="datetime-local"
                name="start_datetime"
                value={form.start_datetime}
                onChange={(e) => updateForm("start_datetime", e.target.value)}
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field">
              <span>End date and time</span>
              <input
                type="datetime-local"
                name="end_datetime"
                value={form.end_datetime}
                onChange={(e) => updateForm("end_datetime", e.target.value)}
                required
                disabled={submitting}
              />
            </label>

            <label className="op-field op-field-full">
              <span>Description</span>
              <textarea
                name="description"
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                placeholder="Describe the event and its purpose"
                rows={3}
                required
                disabled={submitting}
              />
            </label>

            <div className="op-form-footer">
              <span className="op-muted">
                Submitted events will appear in your event list.
              </span>
              <button
                type="submit"
                className="op-button op-button-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit event"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="op-panel">
        <div className="op-list-header">
          <div>
            <span className="op-section-kicker">EVENT REGISTER</span>
            <h2>{canReview ? "All events" : "My events"}</h2>
            <p>
              Showing {filteredEvents.length} of {events.length} events
            </p>
          </div>
        </div>

        <div className="op-toolbar">
          <label className="op-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search event, venue or type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <select
            className="op-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter events by status"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        {loading ? (
          <div className="op-empty-state">Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="op-empty-state">
            <span className="op-empty-icon" aria-hidden="true">
              ◷
            </span>
            <strong>No events found</strong>
            <p>
              {events.length
                ? "Try changing your search or status filter."
                : "Events submitted in this view will appear here."}
            </p>
          </div>
        ) : (
          <div className="op-record-grid">
            {filteredEvents.map((item) => (
              <article className="op-record-card" key={item.event_id}>
                <div className="op-record-topline">
                  <span className="op-record-category">
                    {String(item.event_type || "EVENT").replaceAll("_", " ")}
                  </span>
                  <span
                    className={`op-status status-${statusClass(item.status)}`}
                  >
                    {item.status || "Unknown"}
                  </span>
                </div>

                <h3>{item.event_name || "Untitled event"}</h3>
                <p className="op-record-description">
                  {item.description || "No description provided."}
                </p>

                <div className="op-record-meta">
                  <div>
                    <span className="op-meta-icon" aria-hidden="true">
                      ⌖
                    </span>
                    <span>{item.venue || "Venue not specified"}</span>
                  </div>
                  <div>
                    <span className="op-meta-icon" aria-hidden="true">
                      ◷
                    </span>
                    <span>{formatDate(item.start_datetime)}</span>
                  </div>
                  <div>
                    <span className="op-meta-icon" aria-hidden="true">
                      ◉
                    </span>
                    <span>
                      {item.expected_attendees ?? "—"} expected attendees
                    </span>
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
                  <summary>View event details</summary>
                  <div className="op-detail-grid">
                    <div>
                      <span>Start</span>
                      <strong>{formatDate(item.start_datetime)}</strong>
                    </div>
                    <div>
                      <span>End</span>
                      <strong>{formatDate(item.end_datetime)}</strong>
                    </div>
                    <div>
                      <span>Venue</span>
                      <strong>{item.venue || "—"}</strong>
                    </div>
                    <div>
                      <span>Attendees</span>
                      <strong>{item.expected_attendees ?? "—"}</strong>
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
                        value={remarks[item.event_id] || ""}
                        onChange={(e) =>
                          setRemarks((previous) => ({
                            ...previous,
                            [item.event_id]: e.target.value,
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
                        onClick={() => updateStatus(item.event_id, "APPROVED")}
                      >
                        {updatingId === item.event_id
                          ? "Updating..."
                          : "Approve event"}
                      </button>
                      <button
                        type="button"
                        className="op-button op-button-danger"
                        disabled={updatingId !== null}
                        onClick={() => updateStatus(item.event_id, "REJECTED")}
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
