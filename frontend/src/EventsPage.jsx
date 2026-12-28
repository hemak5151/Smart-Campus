import { useCallback, useEffect, useState } from "react";
import "./EventsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const INITIAL_FORM = {
  event_name: "",
  event_type: "SEMINAR",
  description: "",
  venue: "",
  start_datetime: "",
  end_datetime: "",
  expected_attendees: 1,
};

function EventsPage({ token, canReview }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [remarks, setRemarks] = useState({});

  const [form, setForm] = useState(INITIAL_FORM);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const endpoint = canReview ? "/events/all" : "/events/";

      const response = await fetch(`${API_BASE}${endpoint}`, {
        headers,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load events.");
      }

      setEvents(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, canReview]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const submitEvent = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError("");
    setSuccess("");

    if (new Date(form.end_datetime) <= new Date(form.start_datetime)) {
      setError(
        "Event end date and time must be after the start date and time.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/events/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...form,
          expected_attendees: Number(form.expected_attendees),
          start_datetime: new Date(form.start_datetime).toISOString(),
          end_datetime: new Date(form.end_datetime).toISOString(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit event.");
      }

      setSuccess("Event submitted successfully.");
      setForm(INITIAL_FORM);
      await loadEvents();
    } catch (err) {
      setError(err.message);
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
      const response = await fetch(`${API_BASE}/events/${eventId}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          status,
          remarks: remarks[eventId]?.trim() || null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update event status.");
      }

      setSuccess(`Event ${status.toLowerCase()} successfully.`);

      setRemarks((previous) => ({
        ...previous,
        [eventId]: "",
      }));

      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
  };

  return (
    <div className="events-page">
      <div className="events-heading">
        <div>
          <h2>Event & Activity Approvals</h2>
          <p>Submit events and track their approval status.</p>
        </div>

        <button
          type="button"
          className="event-refresh"
          onClick={loadEvents}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && <div className="event-alert error">{error}</div>}
      {success && <div className="event-alert success">{success}</div>}

      {!canReview && (
        <form className="event-form" onSubmit={submitEvent}>
          <h3>Submit an Event</h3>

          <div className="event-form-grid">
            <label>
              Event Name
              <input
                name="event_name"
                value={form.event_name}
                onChange={handleChange}
                placeholder="Enter event name"
                required
                disabled={submitting}
              />
            </label>

            <label>
              Event Type
              <select
                name="event_type"
                value={form.event_type}
                onChange={handleChange}
                required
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

            <label>
              Venue
              <input
                name="venue"
                value={form.venue}
                onChange={handleChange}
                placeholder="Enter event venue"
                required
                disabled={submitting}
              />
            </label>

            <label>
              Expected Attendees
              <input
                type="number"
                name="expected_attendees"
                min="1"
                value={form.expected_attendees}
                onChange={handleChange}
                required
                disabled={submitting}
              />
            </label>

            <label>
              Start Date and Time
              <input
                type="datetime-local"
                name="start_datetime"
                value={form.start_datetime}
                onChange={handleChange}
                required
                disabled={submitting}
              />
            </label>

            <label>
              End Date and Time
              <input
                type="datetime-local"
                name="end_datetime"
                value={form.end_datetime}
                onChange={handleChange}
                required
                disabled={submitting}
              />
            </label>

            <label className="event-full-width">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the event and its purpose"
                rows="4"
                required
                disabled={submitting}
              />
            </label>
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Event"}
          </button>
        </form>
      )}

      <section className="event-list">
        <div className="event-list-heading">
          <h3>{canReview ? "All Events" : "My Events"}</h3>
          <span>{events.length} records</span>
        </div>

        {loading ? (
          <p className="event-empty">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="event-empty">No events found.</p>
        ) : (
          <div className="event-table-wrapper">
            <table className="event-table">
              <thead>
                <tr>
                  {canReview && <th>Requester</th>}
                  <th>Event</th>
                  <th>Type</th>
                  <th>Venue</th>
                  <th>Attendees</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Description</th>
                  <th>Status</th>
                  {canReview && <th>Review Action</th>}
                </tr>
              </thead>

              <tbody>
                {events.map((item) => (
                  <tr key={item.event_id}>
                    {canReview && <td>#{item.user_id}</td>}

                    <td>{item.event_name}</td>
                    <td>{item.event_type}</td>
                    <td>{item.venue}</td>
                    <td>{item.expected_attendees}</td>
                    <td>{formatDate(item.start_datetime)}</td>
                    <td>{formatDate(item.end_datetime)}</td>
                    <td>{item.description || "—"}</td>

                    <td>
                      <span
                        className={`event-status ${String(
                          item.status || "",
                        ).toLowerCase()}`}
                      >
                        {item.status || "Unknown"}
                      </span>
                    </td>

                    {canReview && (
                      <td className="event-actions">
                        {item.status === "PENDING" ? (
                          <>
                            <textarea
                              rows="2"
                              placeholder="Remarks (optional)"
                              value={remarks[item.event_id] || ""}
                              onChange={(event) =>
                                setRemarks((previous) => ({
                                  ...previous,
                                  [item.event_id]: event.target.value,
                                }))
                              }
                              disabled={updatingId !== null}
                            />

                            <button
                              type="button"
                              className="event-approve"
                              disabled={updatingId !== null}
                              onClick={() =>
                                updateStatus(item.event_id, "APPROVED")
                              }
                            >
                              {updatingId === item.event_id
                                ? "Updating..."
                                : "Approve"}
                            </button>

                            <button
                              type="button"
                              className="event-reject"
                              disabled={updatingId !== null}
                              onClick={() =>
                                updateStatus(item.event_id, "REJECTED")
                              }
                            >
                              Reject
                            </button>
                          </>
                        ) : item.status === "APPROVED" ? (
                          <span>Awaiting assigned staff completion</span>
                        ) : (
                          <span>Action completed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default EventsPage;
