import { useEffect, useState } from "react";
import "./AnalyticsPage.css";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const REPORTS = {
  "room-utilization": {
    label: "Room Utilization",
    endpoint: "room-utilization",
  },
  "staff-requests": {
    label: "Staff Requests",
    endpoint: "staff-requests",
  },
  complaints: {
    label: "Maintenance Complaints",
    endpoint: "complaints",
  },
  requisitions: {
    label: "Resource Requisitions",
    endpoint: "requisitions",
  },
  events: {
    label: "Event Approvals",
    endpoint: "events",
  },
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN");
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function AnalyticsPage({ token }) {
  const today = new Date().toISOString().slice(0, 10);
  const firstDay = `${today.slice(0, 7)}-01`;

  const [reportType, setReportType] = useState("room-utilization");
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedReport = REPORTS[reportType];

  async function loadReport() {
    setLoading(true);
    setError("");
    setReport(null);

    try {
      const response = await fetch(
        `${API_BASE}/analytics/${selectedReport.endpoint}?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load report.");
      }

      setReport(data);
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }

  async function exportReport() {
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/analytics/${selectedReport.endpoint}/export?start_date=${startDate}&end_date=${endDate}`,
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
      link.download = `${reportType}_${startDate}_${endDate}.csv`;
      link.click();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "CSV export failed.");
    }
  }

  useEffect(() => {
    loadReport();
  }, []);

  const isRoomReport = reportType === "room-utilization";
  const records = report?.records || [];
  const statusSummary = report?.status_summary || {};

  const columns = records.length > 0 ? Object.keys(records[0]) : [];

  return (
    <div className="analytics-page">
      <div className="analytics-heading">
        <div>
          <p className="eyebrow">CAMPUS INSIGHTS</p>
          <h1>Analytics & Reports</h1>
          <p>Monitor campus operations and resource utilization.</p>
        </div>

        <button
          className="analytics-export"
          onClick={exportReport}
          disabled={!report || loading}
        >
          Export CSV
        </button>
      </div>

      <section className="analytics-filters">
        <label>
          Report Type
          <select
            value={reportType}
            onChange={(e) => {
              setReportType(e.target.value);
              setReport(null);
            }}
          >
            {Object.entries(REPORTS).map(([value, item]) => (
              <option key={value} value={value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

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
          {isRoomReport ? (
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
          ) : (
            <>
              <section className="analytics-stats">
                <article>
                  <span>Total Records</span>
                  <strong>{report.total_records}</strong>
                </article>

                {Object.entries(statusSummary).map(([status, count]) => (
                  <article key={status}>
                    <span>{status.replaceAll("_", " ")}</span>
                    <strong>{count}</strong>
                  </article>
                ))}
              </section>

              <section className="analytics-table-section">
                <div className="analytics-table-heading">
                  <div>
                    <h2>{selectedReport.label} Report</h2>
                    <p>
                      {report.start_date} to {report.end_date}
                    </p>
                  </div>
                </div>

                <div className="analytics-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        {columns.map((column) => (
                          <th key={column}>{column.replaceAll("_", " ")}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {records.map((record, index) => (
                        <tr key={record.record_id ?? index}>
                          {columns.map((column) => (
                            <td key={column}>
                              {column.includes("date") ||
                              column.includes("datetime")
                                ? formatDate(record[column])
                                : formatValue(record[column])}
                            </td>
                          ))}
                        </tr>
                      ))}

                      {records.length === 0 && (
                        <tr>
                          <td colSpan={Math.max(columns.length, 1)}>
                            No records found for this date range.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
