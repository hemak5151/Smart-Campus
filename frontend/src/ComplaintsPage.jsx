import { useCallback, useEffect, useState } from "react";
import "./ComplaintsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

function getList(data) {
  if (Array.isArray(data)) return data;
  return data?.complaints || data?.items || data?.results || [];
}

function ComplaintsPage({ token, canReview = false }) {
  const [complaints, setComplaints] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [remarks, setRemarks] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    category: "ELECTRICAL",
    subject: "",
    description: "",
    location: "",
  });

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const endpoint = canReview
        ? `${API_BASE}/complaints/all`
        : `${API_BASE}/complaints/`;

      const response = await fetch(endpoint, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load complaints.");
      }

      setComplaints(getList(data));
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token, canReview]);

  async function loadStaffUsers() {
    try {
      const response = await fetch(`${API_BASE}/users/?page=1&page_size=100`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load staff users.");
      }

      setStaffUsers(
        (data.users || []).filter(
          (user) =>
            user.account_status === "ACTIVE" && user.roles?.includes("Staff"),
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadComplaints();

    if (canReview) {
      loadStaffUsers();
    }
  }, [loadComplaints, canReview]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function submitComplaint(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_BASE}/complaints/`, {
        method: "POST",
        headers,
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit complaint.");
      }

      setForm({
        category: "ELECTRICAL",
        subject: "",
        description: "",
        location: "",
      });

      setSuccess("Complaint submitted successfully.");
      await loadComplaints();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function assignComplaint(complaintId) {
    const staffId = assignments[complaintId];

    if (!staffId) {
      setError("Please select a staff member.");
      return;
    }

    setError("");
    setSuccess("");
    setAssigning(complaintId);

    try {
      const response = await fetch(
        `${API_BASE}/complaints/${complaintId}/assign`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            assigned_to: Number(staffId),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to assign complaint.");
      }

      // Update the complaint immediately so assignment controls disappear.
      setComplaints((previous) =>
        previous.map((complaint) =>
          complaint.complaint_id === complaintId
            ? { ...complaint, assigned_to: Number(staffId) }
            : complaint,
        ),
      );

      setAssignments((previous) => ({
        ...previous,
        [complaintId]: "",
      }));

      setSuccess("Complaint assigned successfully.");
    } catch (err) {
      setError(err.message || "Unable to assign complaint.");
    } finally {
      setAssigning(null);
    }
  }

  async function updateStatus(complaint, status) {
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE}/complaints/${complaint.complaint_id}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            status,
            remarks: remarks[complaint.complaint_id] || "",
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update complaint status.");
      }

      setSuccess(`Complaint status updated to ${status}.`);
      await loadComplaints();
    } catch (err) {
      setError(err.message);
    }
  }

  function nextStatuses(status) {
    if (status === "OPEN") return ["IN_PROGRESS"];
    if (status === "IN_PROGRESS") return ["RESOLVED"];
    if (status === "RESOLVED") return ["CLOSED"];
    return [];
  }

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN");
  }

  return (
    <div className="complaints-page">
      <div className="complaints-heading">
        <div>
          <p className="eyebrow">CAMPUS MAINTENANCE</p>
          <h1>Infrastructure Complaints</h1>
          <p>Report infrastructure issues and track maintenance progress.</p>
        </div>

        <button onClick={loadComplaints} disabled={loading}>
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && <div className="complaints-error">{error}</div>}
      {success && <div className="complaints-success">{success}</div>}

      {
        <section className="complaint-form-section">
          <h2>Submit a Complaint</h2>

          <form onSubmit={submitComplaint}>
            <div className="complaint-form-grid">
              <label>
                Category
                <select
                  name="category"
                  value={form.category}
                  onChange={updateForm}
                >
                  <option value="ELECTRICAL">Electrical</option>
                  <option value="PLUMBING">Plumbing</option>
                  <option value="FURNITURE">Furniture</option>
                  <option value="IT">IT / Network</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label>
                Location
                <input
                  name="location"
                  value={form.location}
                  onChange={updateForm}
                  placeholder="Building, room number..."
                  required
                />
              </label>

              <label className="complaint-full-width">
                Subject
                <input
                  name="subject"
                  value={form.subject}
                  onChange={updateForm}
                  placeholder="Briefly describe the issue"
                  required
                />
              </label>

              <label className="complaint-full-width">
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  placeholder="Provide details about the issue..."
                  rows={4}
                  required
                />
              </label>
            </div>

            <button type="submit" disabled={saving}>
              {saving ? "Submitting..." : "Submit Complaint"}
            </button>
          </form>
        </section>
      }

      <section className="complaints-list-section">
        <div className="complaints-list-heading">
          <div>
            <h2>{canReview ? "All Complaints" : "My Complaints"}</h2>
            <p>{complaints.length} records</p>
          </div>
        </div>

        {loading ? (
          <div className="complaints-empty">Loading complaints...</div>
        ) : complaints.length === 0 ? (
          <div className="complaints-empty">No complaints found.</div>
        ) : (
          <div className="complaints-table-wrapper">
            <table className="complaints-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Requester</th>
                  <th>Category</th>
                  <th>Subject</th>
                  <th>Location</th>
                  <th>Assigned To</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  {canReview && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {complaints.map((complaint) => {
                  const statuses = nextStatuses(complaint.status);

                  return (
                    <tr key={complaint.complaint_id}>
                      <td>#{complaint.complaint_id}</td>

                      <td>#{complaint.user_id}</td>

                      <td>{complaint.category}</td>

                      <td>
                        <strong>{complaint.subject}</strong>
                        <small>{complaint.description}</small>
                      </td>

                      <td>{complaint.location}</td>

                      <td>
                        {complaint.assigned_to
                          ? `User #${complaint.assigned_to}`
                          : "Unassigned"}
                      </td>

                      <td>{formatDate(complaint.created_at)}</td>

                      <td>
                        <span
                          className={`complaint-status ${complaint.status?.toLowerCase()}`}
                        >
                          {complaint.status?.replaceAll("_", " ")}
                        </span>
                      </td>

                      {canReview && (
                        <td>
                          <div className="complaint-review-actions">
                            {!complaint.assigned_to && (
                              <div className="complaint-assignment">
                                <select
                                  value={
                                    assignments[complaint.complaint_id] || ""
                                  }
                                  onChange={(event) =>
                                    setAssignments((previous) => ({
                                      ...previous,
                                      [complaint.complaint_id]:
                                        event.target.value,
                                    }))
                                  }
                                >
                                  <option value="">Select staff...</option>

                                  {staffUsers.map((staff) => (
                                    <option
                                      key={staff.user_id}
                                      value={staff.user_id}
                                    >
                                      {staff.full_name}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  disabled={
                                    !assignments[complaint.complaint_id] ||
                                    assigning === complaint.complaint_id
                                  }
                                  onClick={() =>
                                    assignComplaint(complaint.complaint_id)
                                  }
                                >
                                  {assigning === complaint.complaint_id
                                    ? "Assigning..."
                                    : "Assign"}
                                </button>
                              </div>
                            )}

                            {statuses.length > 0 ? (
                              <>
                                <input
                                  placeholder="Remarks (optional)"
                                  value={remarks[complaint.complaint_id] || ""}
                                  onChange={(event) =>
                                    setRemarks((previous) => ({
                                      ...previous,
                                      [complaint.complaint_id]:
                                        event.target.value,
                                    }))
                                  }
                                />

                                {statuses.map((status) => (
                                  <button
                                    key={status}
                                    onClick={() =>
                                      updateStatus(complaint, status)
                                    }
                                  >
                                    {status.replaceAll("_", " ")}
                                  </button>
                                ))}
                              </>
                            ) : (
                              "Action completed"
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default ComplaintsPage;
