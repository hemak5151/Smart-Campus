import { useEffect, useState } from "react";
import "./AnalyticsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

export default function AnalyticsPage({ token }) {
  const today = new Date().toISOString().slice(0, 10);
  const firstDay = `${today.slice(0, 7)}-01`;

  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/analytics/room-utilization?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || `Request failed (${response.status})`);
      }

      setReport(await response.json());
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  async function exportReport() {
    try {
      const response = await fetch(
        `${API_BASE}/analytics/room-utilization/export?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "CSV export failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `room_utilization_${startDate}_${endDate}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  return (
    <div className="analytics-page">
      <div className="analytics-heading">
        <div>
          <p className="eyebrow">CAMPUS INSIGHTS</p>
          <h1>Analytics & Reports</h1>
          <p>Monitor classroom and laboratory resource utilization.</p>
        </div>
        <button className="analytics-export" onClick={exportReport}>
          Export CSV
        </button>
      </div>

      <section className="analytics-filters">
        <label>
          Start Date
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>

        <label>
          End Date
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>

        <button onClick={loadReport} disabled={loading}>
          {loading ? "Loading..." : "Generate Report"}
        </button>
      </section>

      {error && <div className="analytics-error">{error}</div>}

      {loading && <p className="analytics-message">Loading analytics...</p>}

      {report && !loading && (
        <>
          <section className="analytics-stats">
            <article>
              <span>Total Rooms</span>
              <strong>{report.total_rooms}</strong>
            </article>
            <article>
              <span>Total Bookings</span>
              <strong>{report.total_bookings}</strong>
            </article>
            <article>
              <span>Approved Bookings</span>
              <strong>{report.total_approved_bookings}</strong>
            </article>
            <article>
              <span>Hours Utilized</span>
              <strong>{report.total_hours_utilized}</strong>
            </article>
          </section>

          <section className="analytics-table-section">
            <div className="analytics-table-heading">
              <div>
                <h2>Room-wise Utilization</h2>
                <p>
                  {report.start_date} to {report.end_date}
                </p>
              </div>
            </div>

            <div className="analytics-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Room</th>
                    <th>Type</th>
                    <th>Capacity</th>
                    <th>Bookings</th>
                    <th>Approved</th>
                    <th>Hours Utilized</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rooms.map((room) => (
                    <tr key={room.room_id}>
                      <td>
                        <strong>{room.room_number}</strong>
                        <small>{room.room_name}</small>
                      </td>
                      <td>{room.room_type}</td>
                      <td>{room.capacity}</td>
                      <td>{room.total_bookings}</td>
                      <td>{room.approved_bookings}</td>
                      <td>{room.hours_utilized}</td>
                    </tr>
                  ))}
                  {report.rooms.length === 0 && (
                    <tr>
                      <td colSpan="6">No rooms found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
