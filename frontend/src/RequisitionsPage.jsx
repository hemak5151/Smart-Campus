import { useCallback, useEffect, useState } from "react";
import "./RequisitionsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

function RequisitionsPage({ token, canReview }) {
  const [requisitions, setRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [form, setForm] = useState({
    category: "EQUIPMENT",
    item_name: "",
    quantity: 1,
    estimated_cost: "",
    justification: "",
  });

  const [remarks, setRemarks] = useState({});

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadRequisitions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const endpoint = canReview ? "/requisitions/all" : "/requisitions/";

      const response = await fetch(`${API_BASE}${endpoint}`, {
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load requisitions.");
      }

      setRequisitions(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, canReview]);

  useEffect(() => {
    loadRequisitions();
  }, [loadRequisitions]);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  const submitRequisition = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/requisitions/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity),
          estimated_cost: form.estimated_cost
            ? Number(form.estimated_cost)
            : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit requisition.");
      }

      setSuccess("Requisition submitted successfully.");

      setForm({
        category: "EQUIPMENT",
        item_name: "",
        quantity: 1,
        estimated_cost: "",
        justification: "",
      });

      await loadRequisitions();
    } catch (err) {
      setError(err.message);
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
      const response = await fetch(`${API_BASE}/requisitions/${id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          status,
          remarks: remarks[id] || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update requisition.");
      }

      setSuccess(`Requisition ${status.toLowerCase()} successfully.`);

      await loadRequisitions();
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
    <div className="requisitions-page">
      <div className="requisitions-heading">
        <div>
          <h2>Purchase & Resource Requisitions</h2>
          <p>Submit and track institutional resource requirements.</p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={loadRequisitions}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {error && <div className="requisition-alert error">{error}</div>}

      {success && <div className="requisition-alert success">{success}</div>}

      {!canReview && (
        <form className="requisition-form" onSubmit={submitRequisition}>
          <h3>Submit a Requisition</h3>

          <div className="requisition-form-grid">
            <label>
              Category
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="EQUIPMENT">Equipment</option>
                <option value="STATIONERY">Stationery</option>
                <option value="SOFTWARE">Software</option>
                <option value="FURNITURE">Furniture</option>
                <option value="LABORATORY">Laboratory Resource</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label>
              Item Name
              <input
                name="item_name"
                value={form.item_name}
                onChange={handleChange}
                placeholder="Enter required item"
                required
              />
            </label>

            <label>
              Quantity
              <input
                type="number"
                name="quantity"
                min="1"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Estimated Cost
              <input
                type="number"
                name="estimated_cost"
                min="0"
                step="0.01"
                value={form.estimated_cost}
                onChange={handleChange}
                placeholder="Optional"
              />
            </label>

            <label className="full-width">
              Justification
              <textarea
                name="justification"
                value={form.justification}
                onChange={handleChange}
                placeholder="Explain why this resource is required"
                rows="3"
                required
              />
            </label>
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Requisition"}
          </button>
        </form>
      )}

      <section className="requisition-list">
        <div className="requisition-list-heading">
          <h3>{canReview ? "All Requisitions" : "My Requisitions"}</h3>

          <span>{requisitions.length} records</span>
        </div>

        {loading ? (
          <p className="requisition-empty">Loading requisitions...</p>
        ) : requisitions.length === 0 ? (
          <p className="requisition-empty">No requisitions found.</p>
        ) : (
          <div className="requisition-table-wrapper">
            <table className="requisition-table">
              <thead>
                <tr>
                  {canReview && <th>Requester</th>}
                  <th>Item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Estimated Cost</th>
                  <th>Justification</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  {canReview && <th>Review Action</th>}
                </tr>
              </thead>

              <tbody>
                {requisitions.map((item) => (
                  <tr key={item.requisition_id}>
                    {canReview && <td>#{item.user_id}</td>}

                    <td>{item.item_name}</td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>

                    <td>
                      {item.estimated_cost == null
                        ? "—"
                        : Number(item.estimated_cost).toLocaleString("en-IN")}
                    </td>

                    <td>{item.justification}</td>

                    <td>
                      <span
                        className={`requisition-status ${String(
                          item.status,
                        ).toLowerCase()}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>{formatDate(item.created_at)}</td>

                    {canReview && (
                      <td className="requisition-actions">
                        {item.status === "PENDING" && (
                          <>
                            <textarea
                              rows="2"
                              placeholder="Remarks (optional)"
                              value={remarks[item.requisition_id] || ""}
                              disabled={updatingId !== null}
                              onChange={(event) =>
                                setRemarks({
                                  ...remarks,
                                  [item.requisition_id]: event.target.value,
                                })
                              }
                            />

                            <button
                              type="button"
                              className="approve-button"
                              disabled={updatingId !== null}
                              onClick={() =>
                                updateStatus(item.requisition_id, "APPROVED")
                              }
                            >
                              {updatingId === item.requisition_id
                                ? "Updating..."
                                : "Approve"}
                            </button>

                            <button
                              type="button"
                              className="reject-button"
                              disabled={updatingId !== null}
                              onClick={() =>
                                updateStatus(item.requisition_id, "REJECTED")
                              }
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {item.status === "APPROVED" && (
                          <span>Awaiting assigned staff completion</span>
                        )}

                        {["REJECTED", "COMPLETED"].includes(item.status) && (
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

export default RequisitionsPage;
