import { useMemo, useState } from "react";

const VIDEOS = {
  campus: "https://www.pexels.com/download/video/38468965/",
  research: "https://www.pexels.com/download/video/8328048/",
  teamwork: "https://www.pexels.com/download/video/7692858/",
};

const VIDEO_PAGES = {
  campus:
    "https://www.pexels.com/video/university-campus-on-sunny-day-with-students-walking-38684065/",
  research:
    "https://www.pexels.com/video/man-and-a-woman-looking-at-a-robot-8328042/",
  teamwork: "https://www.pexels.com/video/teamwork-7692863/",
};

const DEMO_DATA = [
  {
    year: "2023-24",
    department: "CSE",
    name: "Computer Science and Engineering",
    eligible: 120,
    placed: 108,
    average: 8.2,
    highest: 18,
    projects: 18,
    awards: 7,
    activities: 12,
  },
  {
    year: "2023-24",
    department: "AIML",
    name: "Artificial Intelligence and Machine Learning",
    eligible: 90,
    placed: 81,
    average: 9.1,
    highest: 20,
    projects: 15,
    awards: 6,
    activities: 10,
  },
  {
    year: "2023-24",
    department: "ISE",
    name: "Information Science and Engineering",
    eligible: 100,
    placed: 87,
    average: 7.8,
    highest: 16,
    projects: 14,
    awards: 5,
    activities: 9,
  },
  {
    year: "2023-24",
    department: "ECE",
    name: "Electronics and Communication Engineering",
    eligible: 95,
    placed: 76,
    average: 6.9,
    highest: 14,
    projects: 12,
    awards: 4,
    activities: 8,
  },
  {
    year: "2023-24",
    department: "ME",
    name: "Mechanical Engineering",
    eligible: 80,
    placed: 60,
    average: 6.2,
    highest: 12,
    projects: 10,
    awards: 3,
    activities: 7,
  },
  {
    year: "2024-25",
    department: "CSE",
    name: "Computer Science and Engineering",
    eligible: 130,
    placed: 119,
    average: 8.8,
    highest: 22,
    projects: 22,
    awards: 9,
    activities: 14,
  },
  {
    year: "2024-25",
    department: "AIML",
    name: "Artificial Intelligence and Machine Learning",
    eligible: 100,
    placed: 93,
    average: 9.6,
    highest: 24,
    projects: 20,
    awards: 8,
    activities: 13,
  },
  {
    year: "2024-25",
    department: "ISE",
    name: "Information Science and Engineering",
    eligible: 110,
    placed: 99,
    average: 8.3,
    highest: 19,
    projects: 18,
    awards: 7,
    activities: 11,
  },
  {
    year: "2024-25",
    department: "ECE",
    name: "Electronics and Communication Engineering",
    eligible: 100,
    placed: 84,
    average: 7.4,
    highest: 16,
    projects: 15,
    awards: 5,
    activities: 10,
  },
  {
    year: "2024-25",
    department: "ME",
    name: "Mechanical Engineering",
    eligible: 85,
    placed: 68,
    average: 6.8,
    highest: 14,
    projects: 13,
    awards: 4,
    activities: 8,
  },
  {
    year: "2025-26",
    department: "CSE",
    name: "Computer Science and Engineering",
    eligible: 140,
    placed: 130,
    average: 9.2,
    highest: 26,
    projects: 26,
    awards: 11,
    activities: 16,
  },
  {
    year: "2025-26",
    department: "AIML",
    name: "Artificial Intelligence and Machine Learning",
    eligible: 110,
    placed: 104,
    average: 10.1,
    highest: 28,
    projects: 24,
    awards: 10,
    activities: 15,
  },
  {
    year: "2025-26",
    department: "ISE",
    name: "Information Science and Engineering",
    eligible: 115,
    placed: 106,
    average: 8.7,
    highest: 21,
    projects: 21,
    awards: 8,
    activities: 13,
  },
  {
    year: "2025-26",
    department: "ECE",
    name: "Electronics and Communication Engineering",
    eligible: 105,
    placed: 91,
    average: 7.9,
    highest: 18,
    projects: 18,
    awards: 7,
    activities: 11,
  },
  {
    year: "2025-26",
    department: "ME",
    name: "Mechanical Engineering",
    eligible: 90,
    placed: 74,
    average: 7.1,
    highest: 15,
    projects: 15,
    awards: 5,
    activities: 9,
  },
];

const YEARS = ["2023-24", "2024-25", "2025-26"];
const DEPARTMENTS = [
  { code: "ALL", name: "All Departments" },
  { code: "CSE", name: "Computer Science and Engineering" },
  { code: "AIML", name: "Artificial Intelligence and Machine Learning" },
  { code: "ISE", name: "Information Science and Engineering" },
  { code: "ECE", name: "Electronics and Communication Engineering" },
  { code: "ME", name: "Mechanical Engineering" },
];

function percentage(placed, eligible) {
  return eligible ? Math.round((placed / eligible) * 100) : 0;
}

function VideoFeature({ src, title, description, label, className = "" }) {
  return (
    <article className={`pd-video-card ${className}`}>
      <video
        className="pd-video"
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={title}
      />
      <div className="pd-video-overlay" />
      <div className="pd-video-content">
        <span className="pd-video-label">{label}</span>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}

export default function PlacementDashboard() {
  const [year, setYear] = useState("2025-26");
  const [department, setDepartment] = useState("ALL");

  const yearRecords = useMemo(
    () => DEMO_DATA.filter((item) => item.year === year),
    [year],
  );

  const selectedRecords = useMemo(
    () =>
      yearRecords.filter(
        (item) => department === "ALL" || item.department === department,
      ),
    [yearRecords, department],
  );

  const totals = useMemo(() => {
    const eligible = selectedRecords.reduce(
      (sum, item) => sum + item.eligible,
      0,
    );
    const placed = selectedRecords.reduce((sum, item) => sum + item.placed, 0);
    const average = selectedRecords.length
      ? selectedRecords.reduce((sum, item) => sum + item.average, 0) /
        selectedRecords.length
      : 0;
    const highest = Math.max(0, ...selectedRecords.map((item) => item.highest));

    return {
      eligible,
      placed,
      rate: percentage(placed, eligible),
      average: average.toFixed(1),
      highest,
      projects: selectedRecords.reduce((sum, item) => sum + item.projects, 0),
      awards: selectedRecords.reduce((sum, item) => sum + item.awards, 0),
      activities: selectedRecords.reduce(
        (sum, item) => sum + item.activities,
        0,
      ),
    };
  }, [selectedRecords]);

  const trendRecords = useMemo(
    () =>
      YEARS.map((selectedYear) => {
        const records = DEMO_DATA.filter(
          (item) =>
            item.year === selectedYear &&
            (department === "ALL" || item.department === department),
        );
        const eligible = records.reduce((sum, item) => sum + item.eligible, 0);
        const placed = records.reduce((sum, item) => sum + item.placed, 0);

        return {
          year: selectedYear,
          rate: percentage(placed, eligible),
          average: records.length
            ? records.reduce((sum, item) => sum + item.average, 0) /
              records.length
            : 0,
        };
      }),
    [department],
  );

  return (
    <div className="placement-dashboard">
      <style>{`
        .placement-dashboard { color:#17243a; }
        .pd-video-hero { position:relative; height:340px; overflow:hidden; border-radius:19px; margin-bottom:20px; background:#102744; }
        .pd-video-hero .pd-video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .pd-video-overlay { position:absolute; inset:0; background:linear-gradient(90deg,rgba(5,18,37,.88),rgba(5,18,37,.48),rgba(5,18,37,.12)); }
        .pd-video-content { position:absolute; z-index:2; inset:auto 28px 27px; color:white; max-width:620px; }
        .pd-video-content h3 { margin:9px 0; font-size:24px; line-height:1.25; }
        .pd-video-content p { margin:0; color:#e0eaf8; font-size:13px; line-height:1.7; }
        .pd-video-label { display:inline-block; padding:6px 10px; border:1px solid rgba(255,255,255,.32); border-radius:20px; color:#e5efff; background:rgba(255,255,255,.1); font-size:10px; font-weight:800; letter-spacing:1px; text-transform:uppercase; }
        .pd-video-strip { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:15px; margin:0 0 20px; }
        .pd-video-card { position:relative; min-height:210px; overflow:hidden; border-radius:14px; background:#142c49; }
        .pd-video-card .pd-video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .pd-video-card .pd-video-content { inset:auto 17px 17px; }
        .pd-video-card .pd-video-content h3 { font-size:17px; }
        .pd-video-card .pd-video-content p { font-size:11px; }
        .pd-notice { padding:13px 15px; border:1px solid #f0d59b; background:#fff8e8; color:#79540c; border-radius:10px; font-size:12px; line-height:1.6; margin-bottom:20px; }
        .pd-filters { display:flex; flex-wrap:wrap; gap:14px; margin-bottom:20px; }
        .pd-filter { flex:1; min-width:210px; }
        .pd-filter label { display:block; font-size:12px; font-weight:650; color:#52647a; margin-bottom:7px; }
        .pd-filter select { width:100%; padding:10px; border:1px solid #d8e1ec; border-radius:8px; background:white; color:#17243a; }
        .pd-stat-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:13px; margin-bottom:20px; }
        .pd-stat { background:white; border:1px solid #e3eaf2; border-radius:12px; padding:17px; }
        .pd-stat span { display:block; color:#718096; font-size:12px; }
        .pd-stat strong { display:block; font-size:25px; margin-top:8px; }
        .pd-stat small { display:block; color:#8996a7; margin-top:5px; font-size:11px; }
        .pd-chart-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; margin-bottom:20px; }
        .pd-panel { background:white; border:1px solid #e3eaf2; border-radius:12px; padding:19px; min-width:0; }
        .pd-panel h3 { margin:0 0 5px; font-size:16px; }
        .pd-subtitle { margin:0 0 18px; color:#7b899b; font-size:12px; }
        .pd-bars { display:flex; align-items:flex-end; justify-content:space-around; gap:12px; height:220px; padding:12px 4px 0; border-bottom:1px solid #dfe6ef; }
        .pd-bar-column { flex:1; min-width:0; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:7px; }
        .pd-bar-value { font-size:11px; font-weight:700; color:#334b6a; }
        .pd-bar { width:min(48px,75%); min-height:3px; background:linear-gradient(180deg,#4d83d1,#2456a6); border-radius:6px 6px 0 0; transition:height .25s ease; }
        .pd-bar-label { font-size:10px; color:#718096; text-align:center; padding-top:8px; }
        .pd-trend-list { display:grid; gap:17px; }
        .pd-trend-row { display:grid; grid-template-columns:65px 1fr 48px; align-items:center; gap:10px; font-size:12px; }
        .pd-track { height:12px; border-radius:20px; background:#edf1f6; overflow:hidden; }
        .pd-fill { height:100%; border-radius:20px; background:#3474bd; transition:width .25s ease; }
        .pd-trend-value { text-align:right; font-weight:700; }
        .pd-achievement-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:13px; }
        .pd-achievement { border:1px solid #e5ebf3; border-radius:10px; padding:17px; background:#fbfcfe; }
        .pd-achievement strong { display:block; font-size:24px; color:#2456a6; margin-bottom:6px; }
        .pd-achievement span { color:#52647a; font-size:12px; }
        .pd-department-table { width:100%; border-collapse:collapse; min-width:520px; }
        .pd-department-table th,.pd-department-table td { text-align:left; padding:12px 9px; border-bottom:1px solid #edf1f6; font-size:12px; }
        .pd-department-table th { color:#718096; background:#f8fafc; font-size:10px; text-transform:uppercase; }
        .pd-table-wrap { overflow-x:auto; }
        .pd-empty { padding:25px; text-align:center; color:#718096; font-size:13px; }
        .pd-video-credit { margin:-10px 0 18px; color:#8793a4; font-size:10px; }
        .pd-video-credit a { color:#5278a8; }
        @media(max-width:850px) { .pd-stat-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .pd-chart-grid { grid-template-columns:1fr; } }
        @media(max-width:600px) { .pd-video-hero { height:290px; } .pd-video-content { inset:auto 18px 20px; } .pd-video-content h3 { font-size:21px; } .pd-video-strip { grid-template-columns:1fr; } }
        @media(max-width:520px) { .pd-stat-grid { grid-template-columns:1fr 1fr; gap:9px; } .pd-stat { padding:13px; } .pd-stat strong { font-size:21px; } .pd-achievement-grid { grid-template-columns:1fr; } }
        @media(prefers-reduced-motion:reduce) { .pd-video { display:none; } }
      `}</style>

      <section className="pd-video-hero">
        <video
          className="pd-video"
          src={VIDEOS.teamwork}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Team collaboration and professional development"
        />
        <div className="pd-video-overlay" />
        <div className="pd-video-content">
          <span className="pd-video-label">Beyond the classroom</span>
          <h3>Ideas become innovation. Potential becomes opportunity.</h3>
          <p>
            Explore student collaboration, technical innovation, career
            preparation and the journey from learning to professional growth.
          </p>
        </div>
      </section>

      <div className="pd-video-strip">
        <VideoFeature
          src={VIDEOS.research}
          title="Research & Emerging Technology"
          description="Robotics, intelligent systems, experimentation and research-led learning."
          label="Innovation"
        />
        <VideoFeature
          src={VIDEOS.campus}
          title="Campus & Student Experience"
          description="A visual glimpse of university life, learning spaces and student communities."
          label="Campus life"
        />
      </div>

      <p className="pd-video-credit">
        Illustrative stock footage:{" "}
        <a href={VIDEO_PAGES.teamwork} target="_blank" rel="noreferrer">
          Teamwork
        </a>
        {" · "}
        <a href={VIDEO_PAGES.research} target="_blank" rel="noreferrer">
          Robotics research
        </a>
        {" · "}
        <a href={VIDEO_PAGES.campus} target="_blank" rel="noreferrer">
          Campus
        </a>
        {" · Not actual RNSIT footage."}
      </p>

      <div className="pd-notice">
        <strong>Demonstration data only:</strong> All placement figures, salary
        packages, projects, awards and activities displayed here are fictional
        sample values created to demonstrate the dashboard. They are not
        verified RNSIT placement records or institutional achievements.
      </div>

      <div className="pd-filters">
        <div className="pd-filter">
          <label htmlFor="pd-year">Academic Year</label>
          <select
            id="pd-year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            {YEARS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="pd-filter">
          <label htmlFor="pd-department">Department</label>
          <select
            id="pd-department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            {DEPARTMENTS.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="pd-stat-grid">
        <div className="pd-stat">
          <span>Students Eligible</span>
          <strong>{totals.eligible}</strong>
          <small>Selected filters</small>
        </div>
        <div className="pd-stat">
          <span>Students Placed</span>
          <strong>{totals.placed}</strong>
          <small>Illustrative count</small>
        </div>
        <div className="pd-stat">
          <span>Placement Rate</span>
          <strong>{totals.rate}%</strong>
          <small>Illustrative percentage</small>
        </div>
        <div className="pd-stat">
          <span>Average Package</span>
          <strong>₹{totals.average} LPA</strong>
          <small>Illustrative package</small>
        </div>
      </section>

      <section className="pd-chart-grid">
        <div className="pd-panel">
          <h3>Department-wise Placement Rate</h3>
          <p className="pd-subtitle">
            Percentage of eligible students placed in {year}
          </p>
          {selectedRecords.length ? (
            <div className="pd-bars">
              {selectedRecords.map((item) => {
                const rate = percentage(item.placed, item.eligible);
                return (
                  <div className="pd-bar-column" key={item.department}>
                    <span className="pd-bar-value">{rate}%</span>
                    <div className="pd-bar" style={{ height: `${rate}%` }} />
                    <span className="pd-bar-label">{item.department}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pd-empty">No records available.</div>
          )}
        </div>

        <div className="pd-panel">
          <h3>Placement Rate Trend</h3>
          <p className="pd-subtitle">
            Academic-year comparison for the selected department scope
          </p>
          <div className="pd-trend-list">
            {trendRecords.map((item) => (
              <div className="pd-trend-row" key={item.year}>
                <span>{item.year}</span>
                <div className="pd-track">
                  <div className="pd-fill" style={{ width: `${item.rate}%` }} />
                </div>
                <span className="pd-trend-value">{item.rate}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pd-panel">
          <h3>Package Overview</h3>
          <p className="pd-subtitle">
            Illustrative average and highest package for the current selection
          </p>
          <div className="pd-achievement-grid">
            <div className="pd-achievement">
              <strong>₹{totals.average} LPA</strong>
              <span>Average package</span>
            </div>
            <div className="pd-achievement">
              <strong>₹{totals.highest} LPA</strong>
              <span>Highest sample package</span>
            </div>
            <div className="pd-achievement">
              <strong>{totals.placed}</strong>
              <span>Students placed</span>
            </div>
          </div>
        </div>

        <div className="pd-panel">
          <h3>Student Achievement Highlights</h3>
          <p className="pd-subtitle">
            Illustrative department activity counts for {year}
          </p>
          <div className="pd-achievement-grid">
            <div className="pd-achievement">
              <strong>{totals.projects}</strong>
              <span>Student projects</span>
            </div>
            <div className="pd-achievement">
              <strong>{totals.awards}</strong>
              <span>Competition awards</span>
            </div>
            <div className="pd-achievement">
              <strong>{totals.activities}</strong>
              <span>Technical activities</span>
            </div>
          </div>
        </div>
      </section>

      <section className="pd-panel">
        <h3>Department Placement Summary</h3>
        <p className="pd-subtitle">
          Compare eligible students, placements and sample packages.
        </p>
        {selectedRecords.length ? (
          <div className="pd-table-wrap">
            <table className="pd-department-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Eligible</th>
                  <th>Placed</th>
                  <th>Placement Rate</th>
                  <th>Average Package</th>
                </tr>
              </thead>
              <tbody>
                {selectedRecords.map((item) => (
                  <tr key={item.department}>
                    <td>{item.name}</td>
                    <td>{item.eligible}</td>
                    <td>{item.placed}</td>
                    <td>{percentage(item.placed, item.eligible)}%</td>
                    <td>₹{item.average.toFixed(1)} LPA</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="pd-empty">
            No sample data available for this selection.
          </div>
        )}
      </section>
    </div>
  );
}
