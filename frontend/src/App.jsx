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
import AdmissionPortal from "./AdmissionPortal";
import StudentAdmission from "./StudentAdmission";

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
  ],
};

const dashboardCards = [
  {
    key: "total_users",
    label: "Total Users",
    color: "blue",
    icon: "Users",
  },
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

const dashboardProfiles = {
  ADMIN: {
    eyebrow: "ADMINISTRATION OVERVIEW",
    description:
      "Monitor campus operations, manage resources and keep track of pending activities.",
    workspaceTitle: "Manage your campus",
    workspaceDescription:
      "Access administration tools, review pending items and monitor campus operations from one place.",
    actions: [
      ["User Management", "Users", "Manage campus users"],
      ["Room & Lab Booking", "CalendarDays", "View room bookings"],
      ["Staff Requests", "ClipboardList", "Review staff requests"],
      ["Analytics & Reports", "ChartNoAxesCombined", "Explore campus reports"],
    ],
  },
  HOD: {
    eyebrow: "DEPARTMENT OVERVIEW",
    description:
      "Review requests, coordinate department resources and monitor ongoing activities.",
    workspaceTitle: "Coordinate your department",
    workspaceDescription:
      "Manage staff requests, review complaints and requisitions, and keep department activities moving.",
    actions: [
      ["Staff Requests", "ClipboardList", "Review staff requests"],
      ["Room & Lab Booking", "CalendarDays", "Manage room bookings"],
      ["Complaints", "Wrench", "Review complaints"],
      ["Analytics & Reports", "ChartNoAxesCombined", "View reports"],
    ],
  },
  FACULTY: {
    eyebrow: "FACULTY WORKSPACE",
    description:
      "Access your bookings, submit requests and stay connected with campus activities.",
    workspaceTitle: "Your teaching workspace",
    workspaceDescription:
      "Use campus services to manage resource bookings, follow up on requests and stay informed about events.",
    actions: [
      ["Room & Lab Booking", "CalendarDays", "Book rooms and labs"],
      ["My Requests", "ClipboardList", "Track your requests"],
      ["Complaints", "Wrench", "Submit or track complaints"],
      ["Requisitions", "ShoppingCart", "Manage requisitions"],
      ["Events", "CalendarCheck", "Explore campus events"],
    ],
  },
  STAFF: {
    eyebrow: "STAFF WORKSPACE",
    description:
      "Keep track of assigned work and access the campus services you use every day.",
    workspaceTitle: "Your daily workspace",
    workspaceDescription:
      "Stay on top of assigned tasks, follow up on requests and access campus operations.",
    actions: [
      ["My Tasks", "ClipboardList", "View assigned tasks"],
      ["My Requests", "FileText", "Track your requests"],
      ["Room & Lab Booking", "CalendarDays", "View room bookings"],
      ["Complaints", "AlertCircle", "Manage complaints"],
      ["Requisitions", "ShoppingCart", "Manage requisitions"],
    ],
  },
};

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
  const [showStudentAdmission, setShowStudentAdmission] = useState(false);

  const [assignedWork, setAssignedWork] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
  });

  const [assignedWorkLoading, setAssignedWorkLoading] = useState(false);
  const [assignedWorkError, setAssignedWorkError] = useState("");

  const [activityItems, setActivityItems] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const [activityRefresh, setActivityRefresh] = useState(0);
  const [activityNow, setActivityNow] = useState(Date.now());

  async function fetchCurrentUser(token) {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Session expired. Please log in again.");
    }

    return response.json();
  }

  // Restore an existing logged-in session.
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

  // Determine the user's assigned roles.
  const roles = user?.roles || [];

  const roleCodes = roles.map((role) => role.role_code);

  const dashboardRole = ["ADMIN", "HOD", "FACULTY", "STAFF"].find((code) =>
    roleCodes.includes(code),
  );

  const canViewCampusSummary = ["ADMIN", "HOD"].includes(dashboardRole);

  // Load campus dashboard summary only for ADMIN and HOD.
  useEffect(() => {
    if (!user || !canViewCampusSummary) {
      setSummary(null);
      setSummaryError("");
      setSummaryLoading(false);
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      setSummaryLoading(true);
      setSummaryError("");

      try {
        const token = localStorage.getItem(TOKEN_KEY);

        const response = await fetch(`${API_BASE}/dashboard/summary`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            response.status === 403
              ? "Your account does not have permission to view dashboard statistics."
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
  }, [user, activePage, canViewCampusSummary]);

  // Load individual assigned work for STAFF.
  useEffect(() => {
    const isStaff = roleCodes.includes("STAFF");

    if (!user || !isStaff) {
      setAssignedWork({
        total: 0,
        inProgress: 0,
        completed: 0,
      });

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
              headers: {
                Authorization: `Bearer ${token}`,
              },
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

        const completedStatuses = ["RESOLVED", "COMPLETED", "CLOSED"];
        const inProgressStatuses = ["IN_PROGRESS", "IN PROGRESS"];

        const completed = tasks.filter((task) =>
          completedStatuses.includes(String(task.status || "").toUpperCase()),
        ).length;

        const inProgress = tasks.filter((task) =>
          inProgressStatuses.includes(String(task.status || "").toUpperCase()),
        ).length;

        if (!cancelled) {
          setAssignedWork({
            total: tasks.length,
            inProgress,
            completed,
          });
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
  }, [user, roleCodes.join(",")]);

  // Load recent notification activity.
  useEffect(() => {
    if (!user || !roleCodes.length) {
      setActivityItems([]);
      return;
    }

    let cancelled = false;

    async function loadActivity() {
      setActivityLoading(true);
      setActivityError("");

      try {
        const token = localStorage.getItem(TOKEN_KEY);

        const response = await fetch(`${API_BASE}/notifications/`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unable to load recent notifications.");
        }

        const data = await response.json();

        if (!cancelled) {
          const notifications = Array.isArray(data) ? data : data.items || [];

          const unread = notifications.filter((item) => !item.is_read);

          setActivityItems(unread.slice(0, 5));
        }
      } catch (err) {
        if (!cancelled) {
          setActivityError(err.message);
        }
      } finally {
        if (!cancelled) {
          setActivityLoading(false);
        }
      }
    }

    loadActivity();

    const interval = setInterval(() => {
      loadActivity();
      setActivityNow(Date.now());
    }, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user, activityRefresh, roleCodes.join(",")]);

  // Login.
  async function handleLogin(event) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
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
      setShowStudentAdmission(false);
    } catch (err) {
      localStorage.removeItem(TOKEN_KEY);
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  // Logout.
  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);

    setUser(null);
    setEmail("");
    setPassword("");
    setSummary(null);
    setSummaryError("");

    setAssignedWork({
      total: 0,
      inProgress: 0,
      completed: 0,
    });

    setAssignedWorkError("");
    setActivePage("Overview");
    setError("");
    setSidebarOpen(false);
    setShowStudentAdmission(false);
    setUnreadCount(0);
  }

  // Show loading screen while checking an existing session.
  if (checkingSession) {
    return <div className="loading-screen">Loading Smart Campus...</div>;
  }

  // Public student admission inquiry portal.
  // This is accessible without logging in.
  if (!user && showStudentAdmission) {
    return (
      <StudentAdmission
        onBack={() => {
          setShowStudentAdmission(false);
          setError("");
        }}
      />
    );
  }

  // Login screen.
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

            <div
              className="student-admission-entry"
              style={{
                marginTop: "22px",
                paddingTop: "20px",
                borderTop: "1px solid #e5e7eb",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  marginBottom: "10px",
                  color: "#64748b",
                  fontSize: "14px",
                }}
              >
                Interested in joining our campus?
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowStudentAdmission(true);
                  setError("");
                }}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "1px solid #2563eb",
                  borderRadius: "8px",
                  background: "#ffffff",
                  color: "#2563eb",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Submit an Admission Inquiry →
              </button>
            </div>

            <p className="login-footer">
              Authorized users only. Contact your administrator for account
              assistance.
            </p>
          </div>
        </section>
      </main>
    );
  }

  // Admission Officer gets the dedicated Admission Portal.
  if (roleCodes.includes("ADMISSION")) {
    return <AdmissionPortal user={user} onLogout={handleLogout} />;
  }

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

  const dashboardProfile =
    dashboardProfiles[dashboardRole] || dashboardProfiles.FACULTY;

  const dashboardActions = dashboardProfile.actions.filter(([page]) =>
    uniqueMenuItems.some((item) => item[0] === page),
  );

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
          ) : ["Events", "Event Approvals"].includes(activePage) &&
            roleCodes.some((code) =>
              ["ADMIN", "HOD", "FACULTY"].includes(code),
            ) ? (
            <EventsPage
              token={localStorage.getItem(TOKEN_KEY)}
              canReview={roleCodes.some((code) =>
                ["ADMIN", "HOD"].includes(code),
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
            <div className="overview-dashboard">
              <section className="overview-hero">
                <div className="overview-hero-content">
                  <p className="eyebrow">{dashboardProfile.eyebrow}</p>

                  <h1>Welcome back, {user.full_name?.split(" ")[0]}!</h1>

                  <p>{dashboardProfile.description}</p>

                  <div className="overview-hero-meta">
                    <span className="overview-role">{roleName}</span>

                    <span>
                      {new Date().toLocaleDateString("en-IN", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </span>
                  </div>
                </div>

                <div className="overview-hero-decoration" aria-hidden="true">
                  <span className="hero-decoration-circle">
                    {iconSymbol("LayoutDashboard")}
                  </span>
                </div>
              </section>

              {canViewCampusSummary && (
                <>
                  {summaryLoading && (
                    <div className="info-banner">
                      Loading dashboard statistics...
                    </div>
                  )}

                  {summaryError && (
                    <div className="info-banner">{summaryError}</div>
                  )}

                  {summary && (
                    <section className="overview-section">
                      <div className="overview-section-heading">
                        <div>
                          <p className="eyebrow">CAMPUS SNAPSHOT</p>
                          <h2>Key statistics</h2>
                        </div>

                        <span className="section-caption">
                          Current dashboard summary
                        </span>
                      </div>

                      <div className="stats-grid">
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

                            const targetPage = pageTargets[card.key]?.find(
                              (page) =>
                                uniqueMenuItems.some(
                                  (item) => item[0] === page,
                                ),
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

                                <span className="stat-card-hint">
                                  View details →
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </section>
                  )}
                </>
              )}

              {roleCodes.includes("STAFF") && (
                <section className="overview-section assigned-work-section">
                  <div className="overview-section-heading">
                    <div>
                      <p className="eyebrow">YOUR RESPONSIBILITIES</p>
                      <h2>My assigned work</h2>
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
                    <div className="stats-grid assigned-stats-grid">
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

              {uniqueMenuItems.some(([page]) => page === "Notifications") && (
                <section className="overview-section activity-feed">
                  <div className="overview-section-heading">
                    <div>
                      <p className="eyebrow">CAMPUS UPDATES</p>
                      <h2>Recent unread activity</h2>
                    </div>

                    <div className="activity-feed-actions">
                      <button
                        type="button"
                        className="text-button"
                        disabled={activityLoading}
                        onClick={() => setActivityRefresh((n) => n + 1)}
                      >
                        {activityLoading ? "Refreshing..." : "↻ Refresh"}
                      </button>

                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setActivePage("Notifications")}
                      >
                        View all →
                      </button>
                    </div>
                  </div>

                  <p className="section-caption">Updates every 30 seconds</p>

                  {activityError && (
                    <div className="info-banner">{activityError}</div>
                  )}

                  {activityLoading && activityItems.length === 0 ? (
                    <div className="info-banner">Loading activity...</div>
                  ) : activityItems.length === 0 ? (
                    !activityError && (
                      <div className="activity-empty">
                        No unread notifications.
                      </div>
                    )
                  ) : (
                    <div className="activity-feed-list">
                      {activityItems.map((item) => (
                        <button
                          type="button"
                          className="activity-feed-item"
                          key={item.notification_id}
                          onClick={() => setActivePage("Notifications")}
                        >
                          <span
                            className={`activity-feed-icon ${activityTone(
                              item.related_module,
                            )}`}
                            aria-hidden="true"
                          >
                            {activitySymbol(item.related_module)}
                          </span>

                          <span className="activity-feed-content">
                            <strong>
                              {item.notification_title || "Campus notification"}
                            </strong>

                            <span>{item.message}</span>

                            <small>
                              {item.related_module || "General"} ·{" "}
                              {relativeActivityTime(
                                item.created_at,
                                activityNow,
                              )}
                            </small>
                          </span>

                          <span
                            className="activity-feed-dot"
                            aria-label="Unread"
                          />

                          <span aria-hidden="true">→</span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <section className="overview-section">
                <div className="overview-section-heading">
                  <div>
                    <p className="eyebrow">QUICK ACCESS</p>
                    <h2>Frequently used services</h2>
                  </div>

                  <span className="section-caption">
                    Choose a service to get started
                  </span>
                </div>

                <div className="quick-actions-grid">
                  {dashboardActions.map(([page, icon, description]) => (
                    <button
                      type="button"
                      className="quick-action-card"
                      key={page}
                      onClick={() => setActivePage(page)}
                    >
                      <span className="quick-action-icon">
                        {iconSymbol(icon)}
                      </span>

                      <span className="quick-action-content">
                        <strong>{page}</strong>
                        <span>{description}</span>
                      </span>

                      <span className="quick-action-arrow">→</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="overview-bottom-grid">
                <article className="workspace-card">
                  <div className="workspace-card-icon">
                    {iconSymbol("LayoutDashboard")}
                  </div>

                  <p className="eyebrow">YOUR WORKSPACE</p>

                  <h2>{dashboardProfile.workspaceTitle}</h2>

                  <p>{dashboardProfile.workspaceDescription}</p>
                </article>

                <article className="account-card overview-account-card">
                  <div className="account-card-heading">
                    <div>
                      <p className="eyebrow">PROFILE DETAILS</p>
                      <h2>Account overview</h2>
                    </div>

                    <div className="account-profile-avatar">
                      {user.full_name?.charAt(0)?.toUpperCase()}
                    </div>
                  </div>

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
                    <span>Account status</span>
                    <strong className="active-status">
                      {user.account_status}
                    </strong>
                  </div>
                </article>
              </section>
            </div>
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

function activityTone(module) {
  const name = String(module || "").toLowerCase();

  if (name.includes("complaint")) return "activity-red";
  if (name.includes("booking")) return "activity-blue";
  if (name.includes("event")) return "activity-purple";
  if (name.includes("requisition")) return "activity-orange";
  if (name.includes("request")) return "activity-green";

  return "activity-neutral";
}

function activitySymbol(module) {
  return {
    "activity-red": "!",
    "activity-blue": "▦",
    "activity-purple": "✓",
    "activity-orange": "▤",
    "activity-green": "☷",
    "activity-neutral": "♧",
  }[activityTone(module)];
}

function relativeActivityTime(date, now) {
  const time = Date.parse(date);

  if (!Number.isFinite(time)) {
    return "Date unavailable";
  }

  const minutes = Math.floor(Math.max(0, now - time) / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  if (minutes < 10080) {
    return `${Math.floor(minutes / 1440)} days ago`;
  }

  return new Date(time).toLocaleDateString("en-IN");
}

function iconSymbol(name) {
  const symbols = {
    LayoutDashboard: "▦",
    Users: "♙",
    Building2: "▤",
    CalendarDays: "▦",
    ClipboardList: "▤",
    FileText: "▤",
    AlertCircle: "!",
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
