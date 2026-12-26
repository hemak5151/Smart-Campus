import { useEffect, useState } from "react";
import "./StaffRequestsPage.css";

const API = "http://127.0.0.1:8000/api/v1";

const categories = [
  "LEAVE",
  "RESOURCE",
  "ADMINISTRATIVE",
  "IT_SUPPORT",
  "OTHER",
];

export default function StaffRequestsPage({ token, canReview }) {
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({
    category: "ADMINISTRATIVE",
    subject: "",
    description: "",
  });
  const [remarks, setRemarks] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof data.detail === "string" ? data.detail : "Request failed.",
      );
    }

    return data;
  }

  async function loadRequests() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(canReview ? "/requests/all" : "/requests/");

      setRequests(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, [token, canReview]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function submitRequest(event) {
    event.preventDefault();
    setError("");
    setMessage("");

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
      setForm({
        category: "ADMINISTRATIVE",
        subject: "",
        description: "",
      });

      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateStatus(requestId, status) {
    setError("");
    setMessage("");

    try {
      await apiRequest(`/requests/${requestId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          remarks: remarks[requestId]?.trim() || null,
        }),
      });

      setMessage(`Request ${status.toLowerCase()} successfully.`);

      setRemarks((previous) => ({
        ...previous,
        [requestId]: "",
      }));

      await loadRequests();
    } catch (err) {
      setError(err.message);
    }
  }

  function formatDate(value) {
    return value ? new Date(value).toLocaleString() : "—";
  }

  return (
    <section className="staff-requests-page">
      <div className="staff-requests-heading">
        <div>
          <span className="staff-section-label">
            {canReview ? "REQUEST MANAGEMENT" : "MY WORKSPACE"}
          </span>
          <h1>{canReview ? "Staff Requests" : "My Requests"}</h1>
          <p>
            {canReview
              ? "Review and manage faculty and staff requests."
              : "Submit requests and track their progress."}
          </p>
        </div>

        <button type="button" onClick={loadRequests}>
          Refresh
        </button>
      </div>

      {error && <div className="staff-message error">{error}</div>}
      {message && <div className="staff-message success">{message}</div>}

      {!canReview && (
        <div className="staff-request-panel">
          <h2>Submit a Request</h2>

          <form onSubmit={submitRequest} className="staff-request-form">
            <label>
              Category
              <select
                value={form.category}
                onChange={(e) => updateForm("category", e.target.value)}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Subject
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={form.subject}
                onChange={(e) => updateForm("subject", e.target.value)}
                placeholder="Enter request subject"
              />
            </label>

            <label className="staff-request-full">
              Description
              <textarea
                required
                minLength={5}
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                placeholder="Describe your request..."
                rows={4}
              />
            </label>

            <button type="submit">Submit Request</button>
          </form>
        </div>
      )}

      <div className="staff-request-panel">
        <div className="staff-request-list-heading">
          <h2>{canReview ? "All Requests" : "Request History"}</h2>
          <span>{requests.length} requests</span>
        </div>

        {loading ? (
          <p>Loading requests...</p>
        ) : requests.length === 0 ? (
          <p>No requests found.</p>
        ) : (
          <div className="staff-request-table-wrap">
            <table>
              <thead>
                <tr>
                  {canReview && <th>Requester ID</th>}
                  <th>Category</th>
                  <th>Subject</th>
                  <th>Description</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  {canReview && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {requests.map((request) => (
                  <tr key={request.request_id}>
                    {canReview && <td>{request.user_id}</td>}
                    <td>{request.category.replaceAll("_", " ")}</td>
                    <td>{request.subject}</td>
                    <td>{request.description}</td>
                    <td>{formatDate(request.created_at)}</td>
                    <td>
                      <span
                        className={`staff-status ${request.status.toLowerCase()}`}
                      >
                        {request.status}
                      </span>
                    </td>
                    <td>{request.remarks || "—"}</td>

                    {canReview && (
                      <td>
                        {["PENDING", "APPROVED"].includes(request.status) && (
                          <div className="staff-review-actions">
                            <input
                              type="text"
                              placeholder="Remarks (optional)"
                              value={remarks[request.request_id] || ""}
                              onChange={(e) =>
                                setRemarks((previous) => ({
                                  ...previous,
                                  [request.request_id]: e.target.value,
                                }))
                              }
                            />

                            {request.status === "PENDING" && (
                              <>
                                <button
                                  onClick={() =>
                                    updateStatus(request.request_id, "APPROVED")
                                  }
                                >
                                  Approve
                                </button>

                                <button
                                  className="staff-reject-button"
                                  onClick={() =>
                                    updateStatus(request.request_id, "REJECTED")
                                  }
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {request.status === "APPROVED" && (
                              <button
                                onClick={() =>
                                  updateStatus(request.request_id, "COMPLETED")
                                }
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
