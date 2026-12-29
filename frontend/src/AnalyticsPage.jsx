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

const CHART_COLORS = [
  "#3478c5",
  "#16a085",
  "#e5a23b",
  "#8b6bc1",
  "#e16b75",
  "#38a6b5",
  "#64748b",
];

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN");
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function numericValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function DonutChart({ items, centerValue, centerLabel }) {
  const total = items.reduce((sum, item) => sum + numericValue(item.value), 0);

  let currentAngle = 0;

  const gradient =
    total > 0
      ? items
          .map((item, index) => {
            const percentage = (numericValue(item.value) / total) * 100;
            const start = currentAngle;
            currentAngle += percentage * 3.6;

            return `${CHART_COLORS[index % CHART_COLORS.length]} ${start}deg ${currentAngle}deg`;
          })
          .join(", ")
      : "#e9eef5 0deg 360deg";

  return (
    <div className="analytics-donut-layout">
      <div
        className="analytics-donut"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="analytics-donut-hole">
          <strong>{centerValue ?? total}</strong>
          <span>{centerLabel || "Total"}</span>
        </div>
      </div>

      <div className="analytics-chart-legend">
        {items.map((item, index) => (
          <div className="analytics-legend-item" key={item.label}>
            <span
              className="analytics-legend-dot"
              style={{
                backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
              }}
            />
            <span className="analytics-legend-label">{item.label}</span>
            <strong>{numericValue(item.value)}</strong>
          </div>
        ))}

        {items.length === 0 && (
          <p className="analytics-no-chart-data">No data available.</p>
        )}
      </div>
    </div>
  );
}

function BarChart({ items, valueLabel = "Bookings" }) {
  const maxValue = Math.max(
    ...items.map((item) => numericValue(item.value)),
    0,
  );

  return (
    <div className="analytics-bar-chart">
      {items.length > 0 ? (
        items.map((item, index) => {
          const value = numericValue(item.value);
          const width = maxValue > 0 ? (value / maxValue) * 100 : 0;

          return (
            <div className="analytics-bar-item" key={item.label}>
              <div className="analytics-bar-info">
                <span title={item.label}>{item.label}</span>
                <strong>
                  {value} {valueLabel}
                </strong>
              </div>

              <div className="analytics-bar-track">
                <div
                  className="analytics-bar-fill"
                  style={{
                    width: `${width}%`,
                    backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                  }}
                />
              </div>
            </div>
          );
        })
      ) : (
        <p className="analytics-no-chart-data">No data available.</p>
      )}
    </div>
  );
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
  const rooms = report?.rooms || [];
  const statusSummary = report?.status_summary || {};
  const columns = records.length > 0 ? Object.keys(records[0]) : [];

  const roomChartItems = rooms.map((room) => ({
    label: room.room_number || room.room_name || `Room ${room.room_id}`,
    value: numericValue(room.total_bookings),
  }));

  const totalBookings = numericValue(report?.total_bookings);
  const approvedBookings = numericValue(report?.total_approved_bookings);
  const otherBookings = Math.max(totalBookings - approvedBookings, 0);

  const roomStatusItems = [
    { label: "Approved", value: approvedBookings },
    { label: "Other bookings", value: otherBookings },
  ];

  const statusChartItems = Object.entries(statusSummary).map(
    ([status, count]) => ({
      label: status.replaceAll("_", " "),
      value: numericValue(count),
    }),
  );

  const statusTotal = statusChartItems.reduce(
    (sum, item) => sum + item.value,
    0,
  );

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
          <span>↓</span> Export CSV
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

              <section className="analytics-charts">
                <article className="analytics-chart-card analytics-chart-wide">
                  <div className="analytics-chart-heading">
                    <div>
                      <span className="analytics-chart-kicker">
                        ROOM ANALYSIS
                      </span>
                      <h2>Bookings by Room</h2>
                      <p>Booking volume across campus rooms.</p>
                    </div>
                    <span className="analytics-chart-icon">▥</span>
                  </div>

                  <BarChart items={roomChartItems} />
                </article>

                <article className="analytics-chart-card">
                  <div className="analytics-chart-heading">
                    <div>
                      <span className="analytics-chart-kicker">
                        BOOKING OVERVIEW
                      </span>
                      <h2>Booking Status</h2>
                      <p>Approved compared with other bookings.</p>
                    </div>
                    <span className="analytics-chart-icon">◉</span>
                  </div>

                  <DonutChart
                    items={roomStatusItems}
                    centerValue={totalBookings}
                    centerLabel="Bookings"
                  />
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
                      {rooms.map((room) => (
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
                      {rooms.length === 0 && (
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

              <section className="analytics-charts">
                <article className="analytics-chart-card">
                  <div className="analytics-chart-heading">
                    <div>
                      <span className="analytics-chart-kicker">
                        STATUS OVERVIEW
                      </span>
                      <h2>Record Distribution</h2>
                      <p>Breakdown by current status.</p>
                    </div>
                    <span className="analytics-chart-icon">◉</span>
                  </div>

                  <DonutChart
                    items={statusChartItems}
                    centerValue={statusTotal}
                    centerLabel="Records"
                  />
                </article>

                <article className="analytics-chart-card analytics-chart-wide">
                  <div className="analytics-chart-heading">
                    <div>
                      <span className="analytics-chart-kicker">
                        STATUS ANALYSIS
                      </span>
                      <h2>Records by Status</h2>
                      <p>Compare the number of records in each status.</p>
                    </div>
                    <span className="analytics-chart-icon">▥</span>
                  </div>

                  <BarChart items={statusChartItems} valueLabel="records" />
                </article>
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
