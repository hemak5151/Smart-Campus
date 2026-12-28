import { useCallback, useEffect, useState } from "react";
import "./NotificationsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

function NotificationsPage({ token, onUnreadCountChange }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [markingId, setMarkingId] = useState(null);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [allResponse, unreadResponse] = await Promise.all([
        fetch(`${API_BASE}/notifications/`, { headers }),
        fetch(`${API_BASE}/notifications/unread`, { headers }),
      ]);

      const allData = await allResponse.json().catch(() => ({}));
      const unreadData = await unreadResponse.json().catch(() => ({}));

      if (!allResponse.ok || !unreadResponse.ok) {
        throw new Error(
          allData.detail ||
            unreadData.detail ||
            "Unable to load notifications.",
        );
      }

      const allItems = Array.isArray(allData)
        ? allData
        : allData.notifications || allData.items || [];

      const unreadItems = Array.isArray(unreadData)
        ? unreadData
        : unreadData.notifications || unreadData.items || [];

      setNotifications(allItems);
      setUnreadCount(unreadItems.length);
      onUnreadCountChange?.(unreadItems.length);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [token, onUnreadCountChange]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (notificationId) => {
    if (markingId !== null) return;

    setError("");
    setMarkingId(notificationId);

    try {
      const response = await fetch(
        `${API_BASE}/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers,
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to mark notification as read.");
      }

      await loadNotifications();
    } catch (err) {
      setError(err.message);
    } finally {
      setMarkingId(null);
    }
  };

  const filteredNotifications = notifications.filter((notification) => {
    const isRead = notification.delivery_status === "READ";

    if (filter === "UNREAD") return !isRead;
    if (filter === "READ") return isRead;

    return true;
  });

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <h2>Notifications</h2>
          <p>Stay updated on requests, approvals and campus activities.</p>
        </div>

        <button
          type="button"
          className="notification-refresh"
          onClick={loadNotifications}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="notification-stats">
        <div className="notification-stat">
          <span>Total Notifications</span>
          <strong>{notifications.length}</strong>
        </div>

        <div className="notification-stat">
          <span>Unread Notifications</span>
          <strong>{unreadCount}</strong>
        </div>

        <div className="notification-stat">
          <span>Read Notifications</span>
          <strong>{Math.max(0, notifications.length - unreadCount)}</strong>
        </div>
      </div>

      <div className="notification-toolbar">
        <div className="notification-filters">
          {["ALL", "UNREAD", "READ"].map((option) => (
            <button
              type="button"
              key={option}
              className={filter === option ? "active" : ""}
              onClick={() => setFilter(option)}
            >
              {option === "ALL"
                ? "All"
                : option === "UNREAD"
                  ? "Unread"
                  : "Read"}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="notification-error">{error}</div>}

      {loading ? (
        <div className="notification-empty">Loading notifications...</div>
      ) : filteredNotifications.length === 0 ? (
        <div className="notification-empty">
          <h3>No notifications found</h3>
          <p>You're all caught up.</p>
        </div>
      ) : (
        <div className="notification-list">
          {filteredNotifications.map((notification) => {
            const isRead = notification.delivery_status === "READ";

            return (
              <div
                className={`notification-card ${isRead ? "read" : "unread"}`}
                key={notification.notification_id}
              >
                <div className="notification-indicator" />

                <div className="notification-content">
                  <div className="notification-card-header">
                    <h3>{notification.notification_title}</h3>

                    <span
                      className={`notification-status ${
                        isRead ? "read" : "unread"
                      }`}
                    >
                      {isRead ? "Read" : "Unread"}
                    </span>
                  </div>

                  <p>{notification.message}</p>

                  <div className="notification-meta">
                    <span>
                      Module: {notification.related_module || "General"}
                    </span>
                    <span>Channel: {notification.channel || "IN_APP"}</span>
                    <span>{formatDate(notification.created_at)}</span>
                  </div>
                </div>

                {!isRead && (
                  <button
                    type="button"
                    className="mark-read-button"
                    onClick={() => markAsRead(notification.notification_id)}
                    disabled={markingId !== null}
                  >
                    {markingId === notification.notification_id
                      ? "Marking..."
                      : "Mark as read"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
