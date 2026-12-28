import { useEffect, useState } from "react";
import "./App.css";
import UsersPage from "./UsersPage";
import DepartmentsPage from "./DepartmentsPage";
import BookingsPage from "./BookingsPage";
import StaffRequestsPage from "./StaffRequestsPage";
import RequisitionsPage from "./RequisitionsPage";
import EventsPage from "./EventsPage";
import NotificationsPage from "./NotificationsPage";
import ApprovalWorkflowsPage from "./ApprovalWorkflowsPage";
import ComplaintsPage from "./ComplaintsPage";
import AnalyticsPage from "./AnalyticsPage";
import MyTasksPage from "./MyTasksPage";

const API_BASE = "http://127.0.0.1:8000/api/v1";
const TOKEN_KEY = "smart_campus_token";

const navigation = {
  ADMIN: [
    ["Overview", "LayoutDashboard"],
    ["User Management", "Users"],
    ["Departments", "Building2"],
    ["Room & Lab Booking", "CalendarDays"],
    ["Staff Requests", "ClipboardList"],
    ["Complaints", "Wrench"],
    ["Requisitions", "ShoppingCart"],
    ["Event Approvals", "CalendarCheck"],
    ["Approval Workflows", "GitBranch"],
    ["Analytics & Reports", "ChartNoAxesCombined"],
    ["Notifications", "Bell"],
  ],
  HOD: [
    ["Overview", "LayoutDashboard"],
    ["Room & Lab Booking", "CalendarDays"],
    ["Staff Requests", "ClipboardList"],
    ["Complaints", "Wrench"],
    ["Requisitions", "ShoppingCart"],
    ["Event Approvals", "CalendarCheck"],
    ["Approval Workflows", "GitBranch"],
    ["Analytics & Reports", "ChartNoAxesCombined"],
    ["Notifications", "Bell"],
  ],
  FACULTY: [
    ["Overview", "LayoutDashboard"],
    ["Room & Lab Booking", "CalendarDays"],
    ["My Requests", "ClipboardList"],
    ["Complaints", "Wrench"],
    ["Requisitions", "ShoppingCart"],
    ["Events", "CalendarCheck"],
    ["Notifications", "Bell"],
  ],
  STAFF: [
    ["Overview", "LayoutDashboard"],
    ["Room & Lab Booking", "CalendarDays"],
    ["My Requests", "FileText"],
    ["Complaints", "AlertCircle"],
    ["Requisitions", "ShoppingCart"],
    ["My Tasks", "ClipboardList"],
    ["Notifications", "Bell"],
    ["Events", "Calendar"],
  ],
};

const dashboardCards = [
  { key: "total_users", label: "Total Users", color: "blue", icon: "Users" },
  {
    key: "total_rooms",
    label: "Total Rooms",
    color: "purple",
    icon: "DoorOpen",
  },
  {
    key: "pending_bookings",
    label: "Pending Bookings",
    color: "orange",
    icon: "CalendarDays",
  },
  {
    key: "pending_staff_requests",
    label: "Pending Staff Requests",
    color: "green",
    icon: "ClipboardList",
  },
  {
    key: "open_complaints",
    label: "Open Complaints",
    color: "red",
    icon: "Wrench",
  },
  {
    key: "pending_requisitions",
    label: "Pending Requisitions",
    color: "teal",
    icon: "ShoppingCart",
  },
  {
    key: "pending_events",
    label: "Pending Events",
    color: "pink",
    icon: "CalendarCheck",
  },
];

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState("Overview");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const [assignedWork, setAssignedWork] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
  });
  const [assignedWorkLoading, setAssignedWorkLoading] = useState(false);
  const [assignedWorkError, setAssignedWorkError] = useState("");

  async function fetchCurrentUser(token) {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error("Session expired. Please log in again.");
    }

    return response.json();
  }

  // Restore logged-in session
  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_KEY);

      if (token) {
        try {
          const userData = await fetchCurrentUser(token);
          setUser(userData);
        } catch {
          localStorage.removeItem(TOKEN_KEY);
        }
      }

      setCheckingSession(false);
    }

    restoreSession();
  }, []);

  // Load dashboard summary
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function loadDashboard() {
      setSummaryLoading(true);
      setSummaryError("");

      try {
        const token = localStorage.getItem(TOKEN_KEY);
        const response = await fetch(`${API_BASE}/dashboard/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          throw new Error(
            response.status === 403
              ? "Your account does not have permission to view system-wide dashboard statistics."
              : "Unable to load dashboard statistics.",
          );
        }

        const data = await response.json();

        if (!cancelled) {
          setSummary(data);
        }
      } catch (err) {
        if (!cancelled) {
          setSummaryError(err.message);
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [user, activePage]);

  // Load individual assigned work for STAFF
  useEffect(() => {
    const isStaff = user?.roles?.some((role) => role.role_code === "STAFF");

    if (!user || !isStaff) {
      setAssignedWork({ total: 0, inProgress: 0, completed: 0 });
      setAssignedWorkError("");
      setAssignedWorkLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAssignedWork() {
      setAssignedWorkLoading(true);
      setAssignedWorkError("");

      try {
        const token = localStorage.getItem(TOKEN_KEY);

        const endpoints = [
          "complaints/my-tasks",
          "requests/my-tasks",
          "requisitions/my-tasks",
          "events/my-tasks",
        ];

        const responses = await Promise.all(
          endpoints.map((endpoint) =>
            fetch(`${API_BASE}/${endpoint}`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ),
        );

        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load your assigned work.");
        }

        const taskGroups = await Promise.all(
          responses.map((response) => response.json()),
        );

        const tasks = taskGroups.flat();

        const completedStatuses = ["RESOLVED", "COMPLETED"];

        const counts = {
          total: tasks.length,
          inProgress: tasks.filter((task) => task.status === "IN_PROGRESS")
            .length,
          completed: tasks.filter((task) =>
            completedStatuses.includes(task.status),
          ).length,
        };

        if (!cancelled) {
          setAssignedWork(counts);
        }
      } catch (err) {
        if (!cancelled) {
          setAssignedWorkError(err.message);
        }
      } finally {
        if (!cancelled) {
          setAssignedWorkLoading(false);
        }
      }
    }

    loadAssignedWork();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Refresh unread notification count
  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;

    async function loadUnreadCount() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return;

      try {
        const response = await fetch(`${API_BASE}/notifications/unread`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) return;

        const data = await response.json();

        const unreadItems = Array.isArray(data)
          ? data
          : data.notifications || data.items || [];

        if (!cancelled) {
          setUnreadCount(unreadItems.length);
        }
      } catch (err) {
        console.error("Unable to refresh unread notification count:", err);
      }
    }

    loadUnreadCount();

    const intervalId = setInterval(loadUnreadCount, 30000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [user, activePage]);

  // Login
  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed. Check your credentials.");
      }

      localStorage.setItem(TOKEN_KEY, data.access_token);
      const userData = await fetchCurrentUser(data.access_token);
      setUser(userData);
      setPassword("");
      setActivePage("Overview");
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setEmail("");
    setPassword("");
    setSummary(null);
    setAssignedWork({ total: 0, inProgress: 0, completed: 0 });
    setActivePage("Overview");
    setError("");
  }

  if (checkingSession) {
    return <div className="loading-screen">Loading Smart Campus...</div>;
  }

  if (!user) {
    return (
      <main className="login-page">
        <section className="login-visual">
          <div className="brand">
            <div className="brand-icon">SC</div>
            <span>Smart Campus</span>
          </div>

          <div className="visual-content">
            <p className="eyebrow">INTEGRATED CAMPUS MANAGEMENT</p>
            <h1>
              One platform.
              <br />A smarter campus.
            </h1>
            <p>
              Manage campus operations, resources, requests and approvals
              through one connected platform.
            </p>
          </div>

          <p className="visual-footer">
            Simplifying campus operations through technology.
          </p>
        </section>

        <section className="login-panel">
          <div className="login-card">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to your account</h2>
            <p className="login-description">
              Enter your credentials to access the Smart Campus portal.
            </p>

            <form onSubmit={handleLogin}>
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />

              <label htmlFor="password">Password</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {error && <div className="error-message">{error}</div>}

              <button className="login-button" type="submit" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="login-footer">
              Authorized users only. Contact your administrator for account
              assistance.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const roles = user.roles || [];
  const roleCodes = roles.map((role) => role.role_code);
  const roleName = roles.map((role) => role.role_name).join(", ") || "User";

  const menuItems = roleCodes.flatMap((code) => navigation[code] || []);

  const uniqueMenuItems = menuItems.filter(
    (item, index, array) =>
      array.findIndex((entry) => entry[0] === item[0]) === index,
  );

  if (!uniqueMenuItems.some((item) => item[0] === "Overview")) {
    uniqueMenuItems.unshift(["Overview", "LayoutDashboard"]);
  }

  const selectedPage = uniqueMenuItems.find((item) => item[0] === activePage);

  const isOverview = activePage === "Overview";

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">SC</div>
          <div>
            <strong>Smart Campus</strong>
            <span>Management Portal</span>
          </div>
        </div>

        <div className="sidebar-section-label">MAIN MENU</div>

        <nav className="sidebar-nav">
          {uniqueMenuItems.map(([label, icon]) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? "nav-active" : ""}`}
              onClick={() => {
                setActivePage(label);
                setSidebarOpen(false);
              }}
            >
              <span className="nav-symbol">{iconSymbol(icon)}</span>
              <span>{label}</span>
              {label === "Notifications" && unreadCount > 0 && (
                <span className="nav-unread-count">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="avatar">
              {user.full_name?.charAt(0)?.toUpperCase()}
            </div>

            <div className="sidebar-user-info">
              <strong>{user.full_name}</strong>
              <span>{roleName}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            ↪ <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>

          <div className="breadcrumb">
            <span>Smart Campus</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <div className="topbar-date">
              {new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>

            <div className="topbar-avatar">
              {user.full_name?.charAt(0)?.toUpperCase()}
            </div>
          </div>
        </header>

        <main className="content-area">
          {activePage === "Staff Requests" ? (
            <StaffRequestsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={true}
            />
          ) : activePage === "My Requests" ? (
            <StaffRequestsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={false}
            />
          ) : activePage === "Room & Lab Booking" ? (
            <BookingsPage
              token={localStorage.getItem(TOKEN_KEY)}
              currentUserId={user.user_id}
              canReview={user.roles?.some(
                (role) =>
                  ["ADMIN", "HOD"].includes(role.role_code) ||
                  ["Administrator", "Head of Department"].includes(
                    role.role_name,
                  ),
              )}
            />
          ) : activePage === "Departments" ? (
            <DepartmentsPage token={localStorage.getItem(TOKEN_KEY)} />
          ) : activePage === "User Management" ? (
            <UsersPage
              token={localStorage.getItem(TOKEN_KEY)}
              currentUserId={user.user_id}
            />
          ) : activePage === "Complaints" ? (
            <ComplaintsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={user.roles?.some(
                (role) =>
                  ["ADMIN", "HOD"].includes(role.role_code) ||
                  ["Administrator", "Head of Department"].includes(
                    role.role_name,
                  ),
              )}
            />
          ) : activePage === "Requisitions" ? (
            <RequisitionsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={user.roles?.some(
                (role) =>
                  ["ADMIN", "HOD"].includes(role.role_code) ||
                  ["Administrator", "Head of Department"].includes(
                    role.role_name,
                  ),
              )}
            />
          ) : ["Events", "Event Approvals"].includes(activePage) ? (
            <EventsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={user.roles?.some(
                (role) =>
                  ["ADMIN", "HOD"].includes(role.role_code) ||
                  ["Administrator", "Head of Department"].includes(
                    role.role_name,
                  ),
              )}
            />
          ) : activePage === "Approval Workflows" ? (
            <ApprovalWorkflowsPage
              token={localStorage.getItem(TOKEN_KEY)}
              currentUser={user}
            />
          ) : activePage === "Notifications" ? (
            <NotificationsPage
              token={localStorage.getItem(TOKEN_KEY)}
              onUnreadCountChange={setUnreadCount}
            />
          ) : activePage === "Analytics & Reports" ? (
            <AnalyticsPage token={localStorage.getItem(TOKEN_KEY)} />
          ) : activePage === "My Tasks" ? (
            <MyTasksPage token={localStorage.getItem(TOKEN_KEY)} />
          ) : isOverview ? (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">CAMPUS OVERVIEW</p>
                  <h1>Welcome, {user.full_name?.split(" ")[0]}</h1>
                  <p>Here's what's happening across your campus.</p>
                </div>

                <span className="role-chip">{roleName}</span>
              </div>

              {summaryLoading && (
                <div className="info-banner">
                  Loading dashboard statistics...
                </div>
              )}

              {summaryError && (
                <div className="info-banner">{summaryError}</div>
              )}

              {summary && (
                <section className="stats-grid">
                  {dashboardCards
                    .filter((card) => summary[card.key] !== undefined)
                    .map((card) => {
                      const pageTargets = {
                        total_users: ["User Management"],
                        total_rooms: ["Room & Lab Booking"],
                        pending_bookings: ["Room & Lab Booking"],
                        pending_staff_requests: [
                          "Staff Requests",
                          "My Requests",
                        ],
                        open_complaints: ["Complaints"],
                        pending_requisitions: ["Requisitions"],
                        pending_events: ["Event Approvals", "Events"],
                      };

                      const targetPage = pageTargets[card.key]?.find((page) =>
                        uniqueMenuItems.some((item) => item[0] === page),
                      );

                      if (!targetPage) return null;

                      return (
                        <button
                          type="button"
                          className="stat-card stat-card-button"
                          key={card.key}
                          onClick={() => setActivePage(targetPage)}
                          aria-label={`View ${card.label}`}
                        >
                          <div className={`stat-icon ${card.color}`}>
                            {iconSymbol(card.icon)}
                          </div>

                          <div className="stat-label">{card.label}</div>
                          <div className="stat-value">
                            {summary[card.key] ?? 0}
                          </div>
                          <span className="stat-card-hint">View details →</span>
                        </button>
                      );
                    })}
                </section>
              )}

              {/* STAFF: Individual assigned-work overview */}
              {roleCodes.includes("STAFF") && (
                <section className="assigned-work-section">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">YOUR TASKS</p>
                      <h2>My Assigned Work</h2>
                    </div>

                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setActivePage("My Tasks")}
                    >
                      View all tasks →
                    </button>
                  </div>

                  {assignedWorkLoading && (
                    <div className="info-banner">
                      Loading your assigned work...
                    </div>
                  )}

                  {assignedWorkError && (
                    <div className="info-banner">{assignedWorkError}</div>
                  )}

                  {!assignedWorkLoading && !assignedWorkError && (
                    <div className="stats-grid">
                      {[
                        {
                          key: "total",
                          label: "Total Assigned",
                          color: "blue",
                          icon: "ClipboardList",
                        },
                        {
                          key: "inProgress",
                          label: "In Progress",
                          color: "orange",
                          icon: "Clock",
                        },
                        {
                          key: "completed",
                          label: "Completed",
                          color: "green",
                          icon: "CheckCircle",
                        },
                      ].map((card) => (
                        <button
                          type="button"
                          className="stat-card stat-card-button"
                          key={card.key}
                          onClick={() => setActivePage("My Tasks")}
                          aria-label={`View ${card.label} tasks`}
                        >
                          <div className={`stat-icon ${card.color}`}>
                            {iconSymbol(card.icon)}
                          </div>

                          <div className="stat-label">{card.label}</div>

                          <div className="stat-value">
                            {assignedWork[card.key]}
                          </div>

                          <span className="stat-card-hint">View tasks →</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <section className="dashboard-lower">
                <article className="welcome-card">
                  <p className="eyebrow">YOUR WORKSPACE</p>
                  <h2>Everything in one place.</h2>
                  <p>
                    Use the navigation menu to access campus services, manage
                    requests and track activities.
                  </p>
                </article>

                <article className="account-card">
                  <h2>Account Overview</h2>

                  <div className="account-detail">
                    <span>Name</span>
                    <strong>{user.full_name}</strong>
                  </div>

                  <div className="account-detail">
                    <span>Email</span>
                    <strong>{user.email}</strong>
                  </div>

                  <div className="account-detail">
                    <span>Department ID</span>
                    <strong>{user.department_id ?? "Not assigned"}</strong>
                  </div>

                  <div className="account-detail">
                    <span>Status</span>
                    <strong className="active-status">
                      {user.account_status}
                    </strong>
                  </div>
                </article>
              </section>
            </>
          ) : (
            <section className="module-placeholder">
              <div className="placeholder-icon">▦</div>
              <p className="eyebrow">SMART CAMPUS MODULE</p>
              <h1>{selectedPage?.[0] || activePage}</h1>
              <p>
                This module is scheduled for frontend implementation. Its
                backend APIs are part of the Smart Campus system.
              </p>

              <button
                className="back-dashboard-button"
                onClick={() => setActivePage("Overview")}
              >
                Back to Overview
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function iconSymbol(name) {
  const symbols = {
    LayoutDashboard: "▦",
    Users: "♙",
    Building2: "▤",
    CalendarDays: "▦",
    ClipboardList: "▤",
    Wrench: "⚒",
    ShoppingCart: "🛒",
    CalendarCheck: "✓",
    GitBranch: "⑂",
    ChartNoAxesCombined: "▥",
    Bell: "♧",
    ListChecks: "☷",
    DoorOpen: "▣",
    Clock: "◷",
    CheckCircle: "✓",
  };

  return symbols[name] || "•";
}

export default App;
