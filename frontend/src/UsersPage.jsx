import { useEffect, useState } from "react";
import "./UsersPage.css";

const API = "http://127.0.0.1:8000/api/v1";

const ROLE_OPTIONS = [
  { id: 1, name: "Administrator" },
  { id: 2, name: "Head of Department" },
  { id: 3, name: "Faculty" },
  { id: 4, name: "Staff" },
];

const emptyForm = {
  full_name: "",
  email: "",
  password: "",
  employee_code: "",
  designation: "",
  department_id: "",
  role_ids: [],
};

export default function UsersPage({ token, currentUserId }) {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [roleSelections, setRoleSelections] = useState({});
  const [roleBusy, setRoleBusy] = useState(null);

  async function apiRequest(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Request failed.");
    }

    return data;
  }

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        `/users/?page=${page}&page_size=${pageSize}`,
      );

      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadDepartments() {
    try {
      const data = await apiRequest("/departments/");
      setDepartments(
        (data.departments || []).filter((department) => department.is_active),
      );
    } catch {
      setDepartments([]);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [page]);

  useEffect(() => {
    loadDepartments();
  }, []);

  function openCreateForm() {
    setEditingUser(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(user) {
    setEditingUser(user);
    setForm({
      full_name: user.full_name,
      email: user.email,
      password: "",
      employee_code: user.employee_code || "",
      designation: user.designation || "",
      department_id: user.department_id ? String(user.department_id) : "",
      role_ids: [],
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingUser(null);
    setForm(emptyForm);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function toggleRole(roleId) {
    setForm((previous) => ({
      ...previous,
      role_ids: previous.role_ids.includes(roleId)
        ? previous.role_ids.filter((id) => id !== roleId)
        : [...previous.role_ids, roleId],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      employee_code: form.employee_code.trim() || null,
      designation: form.designation.trim() || null,
      department_id: form.department_id ? Number(form.department_id) : null,
    };

    try {
      if (editingUser) {
        await apiRequest(`/users/${editingUser.user_id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("User details updated successfully.");
      } else {
        await apiRequest("/users/", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            password: form.password,
            role_ids: form.role_ids,
          }),
        });
        setSuccess("User created successfully.");
      }

      closeForm();
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(user) {
    const nextStatus = user.account_status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (
      !window.confirm(
        `Are you sure you want to set ${user.full_name}'s account to ${nextStatus}?`,
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/users/${user.user_id}/status?account_status=${nextStatus}`,
        { method: "PATCH" },
      );

      setSuccess(`Account ${nextStatus.toLowerCase()} successfully.`);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function assignRole(userId) {
    const roleId = Number(roleSelections[userId]);
    if (!roleId) return;

    setRoleBusy(userId);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/users/${userId}/roles`, {
        method: "POST",
        body: JSON.stringify({ role_id: roleId }),
      });

      setSuccess("Role assigned successfully.");
      setRoleSelections((previous) => ({ ...previous, [userId]: "" }));
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setRoleBusy(null);
    }
  }

  async function removeRole(user, roleName) {
    const role = ROLE_OPTIONS.find((item) => item.name === roleName);
    if (!role) return;

    if (!window.confirm(`Remove ${roleName} role from ${user.full_name}?`)) {
      return;
    }

    setRoleBusy(user.user_id);
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/users/${user.user_id}/roles/${role.id}`, {
        method: "DELETE",
      });

      setSuccess("Role removed successfully.");
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setRoleBusy(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <section className="users-page">
      <div className="users-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>User Management</h1>
          <p>Manage campus accounts, departments and user roles.</p>
        </div>

        <button className="users-primary-button" onClick={openCreateForm}>
          + Add User
        </button>
      </div>

      <div className="users-summary">
        <div>
          <span>Total registered users</span>
          <strong>{total}</strong>
        </div>
        <div>
          <span>Current page</span>
          <strong>
            {page} / {totalPages}
          </strong>
        </div>
      </div>

      {error && <div className="users-alert error">{error}</div>}
      {success && <div className="users-alert success">{success}</div>}

      <div className="users-table-card">
        <div className="users-table-heading">
          <h2>Campus Users</h2>
          <span>{total} accounts</span>
        </div>

        {loading ? (
          <div className="users-empty">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="users-empty">No users found.</div>
        ) : (
          <div className="users-table-scroll">
            <table className="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Employee Code</th>
                  <th>Department</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((user) => (
                  <tr key={user.user_id}>
                    <td>
                      <strong>{user.full_name}</strong>
                      <span className="users-subtext">{user.email}</span>
                    </td>

                    <td>{user.employee_code || "—"}</td>

                    <td>
                      {departments.find(
                        (department) =>
                          department.department_id === user.department_id,
                      )?.department_name ||
                        user.department_id ||
                        "—"}
                    </td>

                    <td>
                      <div className="users-role-list">
                        {(user.roles || []).map((role) => (
                          <span className="users-role-tag" key={role}>
                            {role}
                            <button
                              title={`Remove ${role}`}
                              disabled={roleBusy === user.user_id}
                              onClick={() => removeRole(user, role)}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>

                      <div className="users-assign-role">
                        <select
                          aria-label={`Select role for ${user.full_name}`}
                          value={roleSelections[user.user_id] || ""}
                          onChange={(event) =>
                            setRoleSelections((previous) => ({
                              ...previous,
                              [user.user_id]: event.target.value,
                            }))
                          }
                        >
                          <option value="">Add role...</option>
                          {ROLE_OPTIONS.filter(
                            (role) => !(user.roles || []).includes(role.name),
                          ).map((role) => (
                            <option key={role.id} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>

                        <button
                          disabled={
                            !roleSelections[user.user_id] ||
                            roleBusy === user.user_id
                          }
                          onClick={() => assignRole(user.user_id)}
                        >
                          +
                        </button>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`users-status ${
                          user.account_status === "ACTIVE"
                            ? "status-active"
                            : "status-inactive"
                        }`}
                      >
                        {user.account_status}
                      </span>
                    </td>

                    <td>
                      <div className="users-actions">
                        <button
                          className="users-edit-button"
                          onClick={() => openEditForm(user)}
                        >
                          Edit
                        </button>

                        <button
                          className={
                            user.account_status === "ACTIVE"
                              ? "users-deactivate-button"
                              : "users-activate-button"
                          }
                          disabled={user.user_id === currentUserId}
                          title={
                            user.user_id === currentUserId
                              ? "You cannot change your own account status"
                              : ""
                          }
                          onClick={() => toggleStatus(user)}
                        >
                          {user.account_status === "ACTIVE"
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

        <div className="users-pagination">
          <span>
            Showing {users.length ? (page - 1) * pageSize + 1 : 0}–
            {(page - 1) * pageSize + users.length} of {total}
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="users-modal-backdrop">
          <div className="users-modal">
            <div className="users-modal-heading">
              <div>
                <p className="eyebrow">
                  {editingUser ? "UPDATE ACCOUNT" : "NEW ACCOUNT"}
                </p>
                <h2>{editingUser ? "Edit User" : "Create User"}</h2>
              </div>
              <button onClick={closeForm} aria-label="Close">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Full Name *</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={updateField}
                minLength={2}
                maxLength={150}
                required
              />

              <label>Email Address *</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                required
              />

              {!editingUser && (
                <>
                  <label>Password * (minimum 12 characters)</label>
                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={updateField}
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </>
              )}

              <label>Employee Code</label>
              <input
                name="employee_code"
                value={form.employee_code}
                onChange={updateField}
                maxLength={30}
              />

              <label>Designation</label>
              <input
                name="designation"
                value={form.designation}
                onChange={updateField}
                maxLength={100}
              />

              <label>Department</label>
              <select
                name="department_id"
                value={form.department_id}
                onChange={updateField}
              >
                <option value="">No department assigned</option>
                {departments.map((department) => (
                  <option
                    key={department.department_id}
                    value={department.department_id}
                  >
                    {department.department_name}
                  </option>
                ))}
              </select>

              {!editingUser && (
                <>
                  <label>Assign Roles *</label>
                  <div className="users-role-options">
                    {ROLE_OPTIONS.map((role) => (
                      <label key={role.id}>
                        <input
                          type="checkbox"
                          checked={form.role_ids.includes(role.id)}
                          onChange={() => toggleRole(role.id)}
                        />
                        {role.name}
                      </label>
                    ))}
                  </div>
                </>
              )}

              <div className="users-modal-actions">
                <button
                  type="button"
                  className="users-cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="users-primary-button"
                  disabled={
                    saving || (!editingUser && form.role_ids.length === 0)
                  }
                >
                  {saving
                    ? "Saving..."
                    : editingUser
                      ? "Save Changes"
                      : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
