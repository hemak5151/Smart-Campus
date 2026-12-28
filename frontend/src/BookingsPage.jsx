import { useEffect, useState } from "react";
import "./BookingsPage.css";

const API = "http://127.0.0.1:8000/api/v1";

export default function BookingsPage({ token, currentUserId, canReview }) {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    room_id: "",
    date: "",
    start: "",
    end: "",
    purpose: "",
  });

  async function request(path, options = {}) {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        typeof data.detail === "string"
          ? data.detail
          : "Unable to complete the request.",
      );
    }

    return data;
  }

  async function load() {
    setLoading(true);
    setError("");

    try {
      const [roomData, bookingData] = await Promise.all([
        request("/rooms/"),
        request("/bookings/"),
      ]);

      setRooms(roomData);
      setBookings(bookingData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function submitBooking(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (form.end <= form.start) {
      setError("End time must be later than start time.");
      return;
    }

    try {
      await request("/bookings/", {
        method: "POST",
        body: JSON.stringify({
          room_id: Number(form.room_id),
          user_id: Number(currentUserId),
          booking_date: `${form.date}T00:00:00`,
          start_time: `${form.date}T${form.start}:00`,
          end_time: `${form.date}T${form.end}:00`,
          purpose: form.purpose.trim(),
        }),
      });

      setMessage("Booking submitted successfully.");

      setForm({
        room_id: "",
        date: "",
        start: "",
        end: "",
        purpose: "",
      });

      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(id, status) {
    setError("");
    setMessage("");

    try {
      await request(`/bookings/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setMessage(`Booking ${status.toLowerCase()} successfully.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function roomLabel(id) {
    const room = rooms.find((r) => r.room_id === id);

    return room
      ? `${room.room_number}${room.room_name ? ` - ${room.room_name}` : ""}`
      : `Room ${id}`;
  }

  function timeLabel(value) {
    return value?.slice(11, 16) || "";
  }

  const visibleBookings = canReview
    ? bookings
    : bookings.filter((b) => b.user_id === Number(currentUserId));

  const availableRooms = rooms.filter(
    (r) =>
      r.is_active && r.is_available && r.availability_status === "AVAILABLE",
  );

  return (
    <section className="booking-page">
      <h1>Room & Lab Booking</h1>
      <p>Browse rooms and manage booking requests.</p>

      <button type="button" onClick={load} disabled={loading}>
        {loading ? "Refreshing..." : "Refresh"}
      </button>

      {error && <div className="booking-error">{error}</div>}
      {message && <div className="booking-success">{message}</div>}

      {loading && (
        <div className="booking-loading">Loading rooms and bookings...</div>
      )}

      <div className="booking-panel">
        <h2>Available Rooms</h2>

        <div className="booking-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Room</th>
                <th>Type</th>
                <th>Building ID</th>
                <th>Capacity</th>
              </tr>
            </thead>

            <tbody>
              {availableRooms.map((r) => (
                <tr key={r.room_id}>
                  <td>{roomLabel(r.room_id)}</td>
                  <td>{r.room_type.replaceAll("_", " ")}</td>
                  <td>{r.building_id}</td>
                  <td>{r.capacity}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {!loading && !availableRooms.length && <p>No available rooms.</p>}
        </div>
      </div>

      <div className="booking-panel">
        <h2>New Booking</h2>

        <form className="booking-form" onSubmit={submitBooking}>
          <label>
            Room
            <select
              required
              value={form.room_id}
              onChange={(e) => update("room_id", e.target.value)}
            >
              <option value="">Select room</option>

              {availableRooms.map((r) => (
                <option key={r.room_id} value={r.room_id}>
                  {roomLabel(r.room_id)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Booking Date
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
            />
          </label>

          <label>
            Start Time
            <input
              type="time"
              required
              value={form.start}
              onChange={(e) => update("start", e.target.value)}
            />
          </label>

          <label>
            End Time
            <input
              type="time"
              required
              value={form.end}
              onChange={(e) => update("end", e.target.value)}
            />
          </label>

          <label className="booking-full">
            Purpose
            <textarea
              required
              minLength={3}
              maxLength={255}
              value={form.purpose}
              onChange={(e) => update("purpose", e.target.value)}
            />
          </label>

          <button type="submit" disabled={loading}>
            Submit Booking
          </button>
        </form>
      </div>

      <div className="booking-panel">
        <h2>{canReview ? "Booking Requests" : "My Bookings"}</h2>

        <div className="booking-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Room</th>
                <th>Date</th>
                <th>Time</th>
                <th>Purpose</th>
                <th>Status</th>
                {canReview && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {visibleBookings.map((b) => (
                <tr key={b.booking_id}>
                  <td>{roomLabel(b.room_id)}</td>
                  <td>{b.booking_date.slice(0, 10)}</td>

                  <td>
                    {timeLabel(b.start_time)} – {timeLabel(b.end_time)}
                  </td>

                  <td>{b.purpose}</td>

                  <td>
                    <span
                      className={`booking-status ${b.status.toLowerCase()}`}
                    >
                      {b.status}
                    </span>
                  </td>

                  {canReview && (
                    <td>
                      {b.status === "PENDING" && (
                        <div className="booking-actions">
                          <button
                            disabled={loading}
                            onClick={() =>
                              changeStatus(b.booking_id, "APPROVED")
                            }
                          >
                            Approve
                          </button>

                          <button
                            className="booking-reject"
                            disabled={loading}
                            onClick={() =>
                              changeStatus(b.booking_id, "REJECTED")
                            }
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {!loading && !visibleBookings.length && <p>No bookings found.</p>}
        </div>
      </div>
    </section>
  );
}
