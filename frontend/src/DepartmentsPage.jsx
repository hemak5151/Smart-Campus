import { useEffect, useState } from "react";
import "./DepartmentsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

function DepartmentsPage({ token }) {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [form, setForm] = useState({
    department_name: "",
    department_code: "",
    description: "",
  });

  async function apiRequest(url, options = {}) {
    const response = await fetch(`${API_BASE}${url}`, {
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
          : "The requested operation failed.",
      );
    }

    return data;
  }

  async function loadDepartments() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/departments/");
      setDepartments(data.departments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  function resetForm() {
    setForm({
      department_name: "",
      department_code: "",
      description: "",
    });
    setEditingId(null);
    setShowForm(false);
  }

  function openCreateForm() {
    setError("");
    setSuccess("");
    setForm({
      department_name: "",
      department_code: "",
      description: "",
    });
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(department) {
    setError("");
    setSuccess("");
    setForm({
      department_name: department.department_name || "",
      department_code: department.department_code || "",
      description: department.description || "",
    });
    setEditingId(department.department_id);
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const payload = {
        department_name: form.department_name.trim(),
        department_code: form.department_code.trim().toUpperCase(),
        description: form.description.trim() || null,
      };

      if (editingId !== null) {
        await apiRequest(`/departments/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("Department updated successfully.");
      } else {
        await apiRequest("/departments/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Department created successfully.");
      }

      resetForm();
      await loadDepartments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(department) {
    if (updatingId !== null) return;

    const action = department.is_active ? "deactivate" : "activate";

    if (
      !window.confirm(`Are you sure you want to ${action} this department?`)
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setUpdatingId(department.department_id);

    try {
      await apiRequest(
        `/departments/${department.department_id}/status?is_active=${!department.is_active}`,
        { method: "PATCH" },
      );

      setSuccess(`Department ${action}d successfully.`);
      await loadDepartments();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="departments-page">
      <div className="departments-heading">
        <div>
          <p className="eyebrow">CAMPUS ADMINISTRATION</p>
          <h1>Department Management</h1>
          <p>Manage campus departments and their availability.</p>
        </div>

        <button
          type="button"
          className="department-primary-button"
          onClick={openCreateForm}
        >
          + Add Department
        </button>
      </div>

      <div className="department-summary">
        <article className="department-summary-card">
          <span>Total Departments</span>
          <strong>{departments.length}</strong>
        </article>

        <article className="department-summary-card">
          <span>Active Departments</span>
          <strong>
            {departments.filter((department) => department.is_active).length}
          </strong>
        </article>

        <article className="department-summary-card">
          <span>Inactive Departments</span>
          <strong>
            {departments.filter((department) => !department.is_active).length}
          </strong>
        </article>
      </div>

      {error && <div className="department-alert error">{error}</div>}
      {success && <div className="department-alert success">{success}</div>}

      {showForm && (
        <form className="department-form" onSubmit={handleSubmit}>
          <div className="department-form-heading">
            <h2>
              {editingId !== null ? "Edit Department" : "Create Department"}
            </h2>
            <button
              type="button"
              className="department-close-button"
              onClick={resetForm}
              disabled={saving}
            >
              ✕
            </button>
          </div>

          <div className="department-form-grid">
            <div className="department-field">
              <label htmlFor="department_name">Department Name *</label>
              <input
                id="department_name"
                name="department_name"
                value={form.department_name}
                onChange={handleChange}
                placeholder="e.g. Computer Science and Engineering"
                minLength={2}
                maxLength={150}
                required
                disabled={saving}
              />
            </div>

            <div className="department-field">
              <label htmlFor="department_code">Department Code *</label>
              <input
                id="department_code"
                name="department_code"
                value={form.department_code}
                onChange={handleChange}
                placeholder="e.g. CSE"
                maxLength={30}
                required
                disabled={saving}
              />
            </div>

            <div className="department-field full-width">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter department description"
                rows={3}
                disabled={saving}
              />
            </div>
          </div>

          <div className="department-form-actions">
            <button
              type="button"
              className="department-secondary-button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="department-primary-button"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Save Changes"
                  : "Create Department"}
            </button>
          </div>
        </form>
      )}

      <div className="department-table-card">
        <div className="department-table-heading">
          <div>
            <h2>All Departments</h2>
            <p>Department records registered in Smart Campus.</p>
          </div>

          <button
            type="button"
            className="department-refresh-button"
            onClick={loadDepartments}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="department-empty">Loading departments...</div>
        ) : departments.length === 0 ? (
          <div className="department-empty">
            No departments found. Add your first department.
          </div>
        ) : (
          <div className="department-table-wrapper">
            <table className="department-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Department</th>
                  <th>Code</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {departments.map((department) => (
                  <tr key={department.department_id}>
                    <td>#{department.department_id}</td>

                    <td className="department-name-cell">
                      {department.department_name}
                    </td>

                    <td>
                      <span className="department-code">
                        {department.department_code}
                      </span>
                    </td>

                    <td>{department.description || "—"}</td>

                    <td>
                      <span
                        className={`department-status ${
                          department.is_active ? "active" : "inactive"
                        }`}
                      >
                        {department.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="department-actions">
                        <button
                          type="button"
                          className="department-edit-button"
                          onClick={() => openEditForm(department)}
                          disabled={updatingId !== null || saving}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={updatingId !== null || saving}
                          className={
                            department.is_active
                              ? "department-deactivate-button"
                              : "department-activate-button"
                          }
                          onClick={() => toggleStatus(department)}
                        >
                          {updatingId === department.department_id
                            ? "Updating..."
                            : department.is_active
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </div>
                    </td>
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

export default DepartmentsPage;
