import { useCallback, useEffect, useMemo, useState } from "react";
import CampusExperience from "./admission/CampusExperience";
import PlacementDashboard from "./admission/PlacementDashboard";
import AdmissionChatbot from "./admission/AdmissionChatbot";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const STATUSES = [
  "NEW",
  "CONTACTED",
  "IN_PROGRESS",
  "VISIT_SCHEDULED",
  "CONVERTED",
  "CLOSED",
];

const STATUS_LABELS = {
  NEW: "New",
  CONTACTED: "Contacted",
  IN_PROGRESS: "In Progress",
  VISIT_SCHEDULED: "Visit Scheduled",
  CONVERTED: "Converted",
  CLOSED: "Closed",
};

const APPLICATION_STATUSES = [
  "PENDING_REVIEW",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "WAITLISTED",
];

const APPLICATION_STATUS_LABELS = {
  PENDING_REVIEW: "Pending Review",
  UNDER_REVIEW: "Under Review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WAITLISTED: "Waitlisted",
};

function getToken() {
  return localStorage.getItem("smart_campus_token");
}

async function apiRequest(path, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || data.message || `Request failed (${response.status})`,
    );
  }

  return data;
}

function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.inquiries)) return data.inquiries;
  if (Array.isArray(data?.applications)) return data.applications;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN");
}

function statusClass(status) {
  return `admission-status status-${String(status || "NEW").toLowerCase()}`;
}

export default function AdmissionPortal({ user, onLogout }) {
  const [inquiries, setInquiries] = useState([]);
  const [selected, setSelected] = useState(null);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newStatus, setNewStatus] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [followupNotes, setFollowupNotes] = useState("");
  const [nextFollowupAt, setNextFollowupAt] = useState("");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Main Admission Portal navigation
  const [activeTab, setActiveTab] = useState("inquiries");

  // Applications workspace
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationSearch, setApplicationSearch] = useState("");
  const [applicationStatusFilter, setApplicationStatusFilter] = useState("ALL");
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [applicationStatusDraft, setApplicationStatusDraft] = useState("");

  // --------------------------------------------------
  // INQUIRIES
  // --------------------------------------------------

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const inquiryData = await apiRequest("/admissions/inquiries");
      setInquiries(unwrapList(inquiryData));
    } catch (err) {
      setError(err.message || "Unable to load admission inquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function openInquiry(item) {
    setSelected(item);
    setNewStatus(item.status || "NEW");
    setAssignedTo(item.assigned_to ?? "");
    setFollowupNotes("");
    setNextFollowupAt("");
    setDetailLoading(true);
    setError("");
    setNotice("");

    try {
      const detail = await apiRequest(
        `/admissions/inquiries/${item.inquiry_id}`,
      );

      setSelected(detail);
      setNewStatus(detail.status || item.status || "NEW");
      setAssignedTo(detail.assigned_to ?? "");
    } catch (err) {
      setError(err.message || "Unable to load inquiry details.");
    } finally {
      setDetailLoading(false);
    }
  }

  function updateInquiryInList(inquiryId, changes) {
    setInquiries((current) =>
      current.map((item) =>
        item.inquiry_id === inquiryId ? { ...item, ...changes } : item,
      ),
    );
  }

  async function updateInquiry(event) {
    event.preventDefault();

    if (!selected?.inquiry_id) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        status: newStatus,
        assigned_to: assignedTo === "" ? null : Number(assignedTo),
      };

      const updated = await apiRequest(
        `/admissions/inquiries/${selected.inquiry_id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
      );

      const changes = {
        ...(updated || {}),
        status: updated?.status || newStatus,
        assigned_to:
          updated?.assigned_to !== undefined
            ? updated.assigned_to
            : payload.assigned_to,
      };

      setSelected((current) => ({ ...current, ...changes }));
      updateInquiryInList(selected.inquiry_id, changes);

      setNotice("Inquiry updated successfully.");
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Unable to update inquiry.");
    } finally {
      setSaving(false);
    }
  }

  async function convertInquiry() {
    if (!selected?.inquiry_id) return;

    if (selected.status === "CONVERTED") {
      setNotice("This inquiry has already been converted.");
      return;
    }

    const confirmed = window.confirm(
      `Convert ${selected.student_name || "this inquiry"} to an admission application?`,
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const updated = await apiRequest(
        `/admissions/inquiries/${selected.inquiry_id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: "CONVERTED" }),
        },
      );

      const changes = {
        ...(updated || {}),
        status: updated?.status || "CONVERTED",
      };

      setSelected((current) => ({ ...current, ...changes }));
      setNewStatus("CONVERTED");
      updateInquiryInList(selected.inquiry_id, changes);

      setNotice(
        "Inquiry converted successfully. An admission application has been created with Pending Review status.",
      );

      await loadDashboard();

      try {
        const data = await apiRequest("/admissions/applications");
        setApplications(unwrapList(data));
      } catch {
        // Inquiry conversion has already succeeded.
      }
    } catch (err) {
      setError(err.message || "Unable to convert this inquiry.");
    } finally {
      setSaving(false);
    }
  }

  async function addFollowup(event) {
    event.preventDefault();

    if (!selected?.inquiry_id || !followupNotes.trim()) {
      setError("Enter follow-up notes before submitting.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await apiRequest(
        `/admissions/inquiries/${selected.inquiry_id}/follow-ups`,
        {
          method: "POST",
          body: JSON.stringify({
            notes: followupNotes.trim(),
            next_followup_at: nextFollowupAt || null,
          }),
        },
      );

      setFollowupNotes("");
      setNextFollowupAt("");
      setNotice("Follow-up added successfully.");

      const refreshed = await apiRequest(
        `/admissions/inquiries/${selected.inquiry_id}`,
      );

      setSelected(refreshed);
      setNewStatus(refreshed.status || "NEW");
      setAssignedTo(refreshed.assigned_to ?? "");

      await loadDashboard();
    } catch (err) {
      setError(err.message || "Unable to add follow-up.");
    } finally {
      setSaving(false);
    }
  }

  const filteredInquiries = useMemo(() => {
    const term = search.trim().toLowerCase();

    return inquiries.filter((item) => {
      const matchesSearch =
        !term ||
        [
          item.student_name,
          item.email,
          item.phone,
          item.program,
          item.tracking_code,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
        );

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [inquiries, search, statusFilter]);

  // --------------------------------------------------
  // APPLICATIONS
  // --------------------------------------------------

  const loadApplications = useCallback(async () => {
    setApplicationsLoading(true);
    setError("");

    try {
      const data = await apiRequest("/admissions/applications");
      const applicationList = unwrapList(data);

      setApplications(applicationList);

      if (selectedApplication?.application_id) {
        const refreshedSelection = applicationList.find(
          (application) =>
            application.application_id === selectedApplication.application_id,
        );

        if (refreshedSelection) {
          setSelectedApplication(refreshedSelection);
          setApplicationStatusDraft(
            refreshedSelection.application_status || "PENDING_REVIEW",
          );
        } else {
          setSelectedApplication(null);
          setApplicationStatusDraft("");
        }
      }
    } catch (err) {
      setError(err.message || "Unable to load admission applications.");
    } finally {
      setApplicationsLoading(false);
    }
  }, [selectedApplication?.application_id]);

  function openApplication(application) {
    setSelectedApplication(application);
    setApplicationStatusDraft(
      application.application_status || "PENDING_REVIEW",
    );
    setError("");
    setNotice("");
  }

  async function updateApplicationStatus(event) {
    event.preventDefault();

    if (!selectedApplication?.application_id) return;

    if (!APPLICATION_STATUSES.includes(applicationStatusDraft)) {
      setError("Select a valid application status.");
      return;
    }

    if (selectedApplication.application_status === applicationStatusDraft) {
      setNotice("The application already has this status.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const updated = await apiRequest(
        `/admissions/applications/${selectedApplication.application_id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            application_status: applicationStatusDraft,
          }),
        },
      );

      const updatedApplication = {
        ...selectedApplication,
        ...(updated || {}),
        application_status:
          updated?.application_status || applicationStatusDraft,
      };

      setSelectedApplication(updatedApplication);

      setApplications((current) =>
        current.map((application) =>
          application.application_id === selectedApplication.application_id
            ? { ...application, ...updatedApplication }
            : application,
        ),
      );

      setNotice("Application status updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update application status.");
    } finally {
      setSaving(false);
    }
  }

  const filteredApplications = useMemo(() => {
    const term = applicationSearch.trim().toLowerCase();

    return applications.filter((application) => {
      const matchesSearch =
        !term ||
        [
          application.student_name,
          application.email,
          application.phone,
          application.program,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
        );

      const matchesStatus =
        applicationStatusFilter === "ALL" ||
        application.application_status === applicationStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, applicationSearch, applicationStatusFilter]);

  // --------------------------------------------------
  // TAB NAVIGATION
  // --------------------------------------------------

  function changeTab(tab) {
    setActiveTab(tab);
    setError("");
    setNotice("");

    if (tab === "applications") {
      loadApplications();
    }
  }

  // --------------------------------------------------
  // DASHBOARD COUNTS
  // --------------------------------------------------

  const total = inquiries.length;

  const countFor = (status) =>
    inquiries.filter((item) => item.status === status).length;

  return (
    <div className="admission-portal">
      <style>{`
        .admission-portal {
          min-height: 100vh;
          background: #f4f7fb;
          color: #17243a;
          font-family: Inter, system-ui, Arial, sans-serif;
        }

        .admission-topbar {
          background: #142b4a;
          color: white;
          padding: 18px 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .admission-topbar h2 { margin: 0; font-size: 20px; }
        .admission-topbar p { margin: 5px 0 0; color: #cbd8e8; font-size: 13px; }

        .admission-logout {
          border: 1px solid #a9bdd4;
          background: transparent;
          color: white;
          border-radius: 8px;
          padding: 9px 15px;
          cursor: pointer;
        }

        .admission-content { max-width: 1450px; margin: auto; padding: 30px 5%; }

        .admission-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .admission-heading h1 { margin: 0; font-size: 27px; }
        .admission-heading p { margin: 7px 0 0; color: #68788d; }

        .admission-refresh {
          border: 0;
          border-radius: 8px;
          padding: 10px 16px;
          background: #2456a6;
          color: white;
          cursor: pointer;
        }

        .admission-refresh:disabled { opacity: .6; cursor: not-allowed; }

        .admission-tabs {
          display: flex;
          gap: 8px;
          border-bottom: 1px solid #dce5ef;
          margin-bottom: 22px;
          flex-wrap: wrap;
        }

        .admission-tab {
          border: 0;
          border-bottom: 3px solid transparent;
          background: transparent;
          color: #64748b;
          padding: 12px 19px;
          font: inherit;
          font-size: 14px;
          font-weight: 650;
          cursor: pointer;
        }

        .admission-tab.active { color: #2456a6; border-bottom-color: #2456a6; }

        .admission-stats {
          display: grid;
          grid-template-columns: repeat(7, minmax(100px, 1fr));
          gap: 13px;
          margin-bottom: 24px;
        }

        .admission-stat {
          background: white;
          border: 1px solid #e3eaf2;
          border-radius: 12px;
          padding: 17px;
        }

        .admission-stat span { display: block; color: #708096; font-size: 12px; }
        .admission-stat strong { display: block; font-size: 25px; margin-top: 8px; }

        .admission-workspace {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(340px, .8fr);
          gap: 20px;
          align-items: start;
        }

        .admission-panel {
          background: white;
          border: 1px solid #e3eaf2;
          border-radius: 13px;
          overflow: hidden;
        }

        .admission-panel-header { padding: 18px 20px; border-bottom: 1px solid #edf1f6; }
        .admission-panel-header h3 { margin: 0; font-size: 17px; }
        .admission-panel-body { padding: 18px 20px; }

        .admission-filters {
          display: grid;
          grid-template-columns: 1fr 180px;
          gap: 10px;
          margin-bottom: 15px;
        }

        .admission-portal input,
        .admission-portal select,
        .admission-portal textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #d8e1ec;
          border-radius: 8px;
          padding: 10px 11px;
          background: white;
          color: #17243a;
          font: inherit;
          font-size: 13px;
        }

        .admission-portal textarea { min-height: 95px; resize: vertical; }
        .admission-table-wrap { overflow-x: auto; }
        .admission-table { width: 100%; border-collapse: collapse; min-width: 590px; }

        .admission-table th {
          text-align: left;
          color: #718096;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: .04em;
          padding: 11px 9px;
          background: #f8fafc;
        }

        .admission-table td {
          border-top: 1px solid #edf1f6;
          padding: 13px 9px;
          font-size: 12px;
          vertical-align: middle;
        }

        .admission-table tr.selected-row { background: #eff5ff; }
        .admission-table tbody tr { cursor: pointer; }
        .admission-table tbody tr:hover { background: #f3f7fd; }

        .admission-status {
          display: inline-block;
          border-radius: 20px;
          padding: 5px 9px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          background: #edf1f6;
          color: #46566b;
        }

        .status-new { background: #e8f1ff; color: #2456a6; }
        .status-contacted { background: #fff4db; color: #946200; }
        .status-in_progress { background: #e8eaff; color: #4b50a3; }
        .status-visit_scheduled { background: #e2f5f1; color: #147765; }
        .status-converted, .status-accepted { background: #e1f5e8; color: #18743c; }
        .status-closed, .status-rejected { background: #edf0f3; color: #687385; }
        .status-pending_review { background: #fff4db; color: #946200; }
        .status-under_review { background: #e8eaff; color: #4b50a3; }
        .status-waitlisted { background: #f2eaff; color: #7042a0; }

        .admission-muted { color: #718096; font-size: 12px; }
        .admission-detail-section { margin-bottom: 22px; }

        .admission-detail-section h4 {
          margin: 0 0 13px;
          font-size: 14px;
          padding-bottom: 9px;
          border-bottom: 1px solid #edf1f6;
        }

        .admission-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
        .admission-detail-grid span { display: block; color: #78879a; font-size: 11px; margin-bottom: 5px; }
        .admission-detail-grid strong { display: block; font-size: 13px; overflow-wrap: anywhere; }
        .admission-field { margin-bottom: 13px; }

        .admission-field label {
          display: block;
          font-size: 12px;
          font-weight: 650;
          margin-bottom: 7px;
          color: #46566b;
        }

        .admission-primary {
          border: 0;
          border-radius: 8px;
          padding: 11px 16px;
          background: #2456a6;
          color: white;
          font-weight: 650;
          cursor: pointer;
        }

        .admission-primary:disabled { opacity: .55; cursor: not-allowed; }

        .admission-convert {
          border: 0;
          border-radius: 8px;
          padding: 11px 16px;
          background: #18743c;
          color: white;
          font-weight: 650;
          cursor: pointer;
          margin-left: 8px;
        }

        .admission-convert:disabled { opacity: .55; cursor: not-allowed; }
        .admission-secondary { border: 1px solid #d8e1ec; border-radius: 8px; padding: 9px 13px; background: white; cursor: pointer; }

        .admission-alert { padding: 11px 14px; border-radius: 8px; margin-bottom: 15px; font-size: 13px; line-height: 1.5; }
        .admission-alert.error { background: #fff0f0; color: #a52d2d; }
        .admission-alert.success { background: #eaf8ef; color: #176a36; }

        .admission-empty { text-align: center; padding: 35px 15px; color: #78879a; font-size: 13px; }

        .admission-followup { border-left: 3px solid #c8d8ed; padding: 2px 0 13px 13px; margin: 0 0 13px; }
        .admission-followup p { margin: 5px 0; font-size: 13px; }
        .admission-followup small { color: #78879a; }
        .admission-application-number { color: #2456a6; font-weight: 700; }

        @media(max-width: 1200px) {
          .admission-stats { grid-template-columns: repeat(4, 1fr); }
        }

        @media(max-width: 1050px) {
          .admission-stats { grid-template-columns: repeat(3, 1fr); }
          .admission-workspace { grid-template-columns: 1fr; }
        }

        @media(max-width: 600px) {
          .admission-content { padding: 22px 4%; }
          .admission-stats { grid-template-columns: repeat(2, 1fr); }
          .admission-filters { grid-template-columns: 1fr; }
          .admission-detail-grid { grid-template-columns: 1fr; }
          .admission-convert { margin: 10px 0 0; }
          .admission-tab { padding: 11px 13px; }
        }

/* ==========================================
   SMART CAMPUS - PREMIUM ADMISSION WORKSPACE
========================================== */

.admission-portal {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 10% 0%, #e8efff 0%, transparent 35%),
    #f4f7fc;
  color: #172b49;
  font-family: "DM Sans", sans-serif;
}

/* TOP NAVIGATION */

.admission-portal .admission-topbar {
  min-height: 82px;
  padding: 16px clamp(20px, 5vw, 65px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  background: linear-gradient(110deg, #102344, #193e70);
  color: #ffffff;
  border-bottom: 1px solid #ffffff20;
  box-shadow: 0 5px 25px #10234420;
}

.admission-portal .admission-topbar h2 {
  margin: 0;
  font-family: "Manrope", sans-serif;
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.5px;
}

.admission-portal .admission-topbar p {
  margin: 5px 0 0;
  color: #b9cce6;
  font-size: 11px;
  letter-spacing: 0.5px;
}

.admission-portal .admission-logout {
  padding: 10px 19px;
  border: 1px solid #ffffff45;
  border-radius: 9px;
  background: #ffffff12;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: 0.25s ease;
}

.admission-portal .admission-logout:hover {
  background: #ffffff;
  color: #193e70;
  transform: translateY(-2px);
}

/* MAIN CONTENT */

.admission-portal .admission-content {
  width: min(1440px, 94%);
  margin: 0 auto;
  padding: 38px 0 65px;
}

/* PAGE HEADING */

.admission-portal .admission-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin-bottom: 27px;
  padding: 25px 28px;
  border: 1px solid #e3eaf5;
  border-radius: 17px;
  background: linear-gradient(115deg, #ffffff, #f7f9ff);
  box-shadow: 0 8px 28px #19375e08;
}

.admission-portal .admission-heading h1 {
  margin: 0;
  color: #142b4d;
  font-family: "Manrope", sans-serif;
  font-size: clamp(23px, 3vw, 31px);
  font-weight: 800;
  letter-spacing: -1px;
}

.admission-portal .admission-heading p {
  margin: 9px 0 0;
  color: #718198;
  font-size: 13px;
  line-height: 1.7;
}

.admission-portal .admission-refresh {
  padding: 11px 18px;
  border: 1px solid #cbd9ee;
  border-radius: 9px;
  background: #ffffff;
  color: #2456a6;
  font-size: 12px;
  font-weight: 750;
  cursor: pointer;
  transition: 0.25s ease;
}

.admission-portal .admission-refresh:hover {
  background: #edf3ff;
  border-color: #7799d2;
  transform: translateY(-2px);
}

.admission-portal .admission-refresh:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  transform: none;
}

/* PREMIUM FIVE-TAB NAVIGATION */

.admission-portal .admission-tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 11px;
  margin-bottom: 25px;
  padding: 8px;
  border: 1px solid #e3eaf4;
  border-radius: 15px;
  background: #eaf0f9;
}

.admission-portal .admission-tab:not(.ai-assistant-tab) {
  min-width: 0;
  min-height: 58px;
  padding: 12px 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: #52647e;
  font-size: 12px;
  font-weight: 750;
  line-height: 1.5;
  text-align: center;
  cursor: pointer;
  transition: 0.25s ease;
}

.admission-portal .admission-tab:not(.ai-assistant-tab):hover {
  background: #ffffff;
  color: #2456a6;
  border-color: #dce6f5;
  transform: translateY(-2px);
}

.admission-portal .admission-tab:not(.ai-assistant-tab).active {
  background: #ffffff;
  color: #2456a6;
  border-color: #d9e5f7;
  box-shadow: 0 4px 13px #19375e12;
}

/* ==========================================
   AI ADMISSION ASSISTANT - PREMIUM TAB
========================================== */

.admission-portal .ai-assistant-tab {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  min-height: 58px;
  padding: 9px 12px;
  overflow: hidden;
  border: 1px solid #7659dc;
  border-radius: 11px;
  background: linear-gradient(
    115deg,
    #6338c8 0%,
    #5148d8 48%,
    #2878d5 100%
  );
  color: #ffffff;
  text-align: left;
  cursor: pointer;
  box-shadow:
    0 5px 14px rgba(79, 65, 190, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    border-color 0.25s ease,
    filter 0.25s ease;
}

.admission-portal .ai-assistant-tab::before {
  content: "";
  position: absolute;
  z-index: -1;
  top: -55%;
  left: -35%;
  width: 55%;
  height: 210%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.18),
    transparent
  );
  transform: rotate(25deg);
  transition: left 0.55s ease;
  pointer-events: none;
}

.admission-portal .ai-assistant-tab:hover {
  transform: translateY(-3px);
  border-color: #8b78f0;
  filter: saturate(1.12);
  box-shadow:
    0 9px 22px rgba(79, 65, 190, 0.3),
    0 0 0 3px rgba(112, 91, 224, 0.1);
}

.admission-portal .ai-assistant-tab:hover::before {
  left: 120%;
}

.admission-portal .ai-assistant-tab.active {
  border-color: #a99aff;
  background: linear-gradient(
    115deg,
    #4d27b4 0%,
    #4039c8 48%,
    #1768c4 100%
  );
  color: #ffffff;
  box-shadow:
    0 0 0 3px rgba(105, 83, 220, 0.16),
    0 7px 20px rgba(67, 53, 172, 0.3);
}

.admission-portal .ai-assistant-tab:focus-visible {
  outline: 3px solid #9b8cff;
  outline-offset: 3px;
}

.admission-portal .ai-assistant-icon {
  display: flex;
  flex: 0 0 35px;
  align-items: center;
  justify-content: center;
  width: 35px;
  height: 35px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.17);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.admission-portal .ai-sparkle {
  display: inline-block;
  color: #ffffff;
  font-size: 23px;
  line-height: 1;
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.7);
  animation: ai-sparkle-glow 2.2s ease-in-out infinite;
}

.admission-portal .ai-assistant-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  gap: 4px;
}

.admission-portal .ai-assistant-copy strong {
  display: block;
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: 0.1px;
  overflow-wrap: anywhere;
}

.admission-portal .ai-assistant-copy small {
  display: block;
  color: rgba(255, 255, 255, 0.83);
  font-size: 9px;
  font-weight: 550;
  line-height: 1.3;
}

.admission-portal .ai-assistant-arrow {
  display: flex;
  flex: 0 0 25px;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  border: 1px solid rgba(255, 255, 255, 0.27);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
  font-size: 16px;
  font-weight: 800;
  line-height: 1;
  transition:
    transform 0.25s ease,
    background 0.25s ease;
}

.admission-portal .ai-assistant-tab:hover .ai-assistant-arrow {
  transform: translate(2px, -2px);
  background: rgba(255, 255, 255, 0.25);
}

@keyframes ai-sparkle-glow {
  0%, 100% {
    transform: scale(1) rotate(0deg);
    opacity: 0.9;
  }

  50% {
    transform: scale(1.16) rotate(12deg);
    opacity: 1;
  }
}

/* DASHBOARD STATISTICS */

.admission-portal .admission-stats {
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 13px;
  margin-bottom: 25px;
}

.admission-portal .admission-stat {
  position: relative;
  overflow: hidden;
  padding: 19px 16px;
  border: 1px solid #e5ebf4;
  border-radius: 13px;
  background: linear-gradient(145deg, #ffffff, #f9fbff);
  box-shadow: 0 5px 18px #19375e08;
  transition: 0.25s ease;
}

.admission-portal .admission-stat:hover {
  transform: translateY(-3px);
  border-color: #c7d8f2;
  box-shadow: 0 10px 24px #19375e12;
}

.admission-portal .admission-stat span {
  color: #78879c;
  font-size: 11px;
  font-weight: 650;
  line-height: 1.5;
}

.admission-portal .admission-stat strong {
  margin-top: 10px;
  color: #1d427b;
  font-family: "Manrope", sans-serif;
  font-size: 28px;
  font-weight: 800;
}

/* WORKSPACE PANELS */

.admission-portal .admission-workspace {
  gap: 20px;
}

.admission-portal .admission-panel {
  border: 1px solid #e3eaf3;
  border-radius: 15px;
  background: #ffffff;
  box-shadow: 0 8px 28px #19375e08;
  transition: box-shadow 0.25s ease;
}

.admission-portal .admission-panel:hover {
  box-shadow: 0 12px 32px #19375e0d;
}

.admission-portal .admission-panel-header {
  padding: 20px 22px;
  background: linear-gradient(110deg, #ffffff, #f8faff);
  border-bottom: 1px solid #edf1f7;
}

.admission-portal .admission-panel-header h3 {
  color: #1b3559;
  font-family: "Manrope", sans-serif;
  font-size: 16px;
  font-weight: 800;
}

.admission-portal .admission-panel-body {
  padding: 21px;
}

/* INPUTS AND FILTERS */

.admission-portal input,
.admission-portal select,
.admission-portal textarea {
  border: 1px solid #dce4ef;
  border-radius: 9px;
  background: #fbfcff;
  color: #203650;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.admission-portal input:focus,
.admission-portal select:focus,
.admission-portal textarea:focus {
  outline: none;
  border-color: #638bd0;
  background: #ffffff;
  box-shadow: 0 0 0 3px #3569c218;
}

.admission-portal input::placeholder,
.admission-portal textarea::placeholder {
  color: #9aa7b8;
}

/* TABLE */

.admission-portal .admission-table th {
  padding: 14px 11px;
  background: #f2f6fc;
  color: #61738c;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.7px;
}

.admission-portal .admission-table td {
  padding: 15px 11px;
  color: #43546b;
  line-height: 1.5;
}

.admission-portal .admission-table tbody tr {
  transition: background 0.2s ease;
}

.admission-portal .admission-table tbody tr:hover {
  background: #f2f6ff;
}

.admission-portal .admission-table tr.selected-row {
  background: #eaf1ff;
}

/* ACTION BUTTONS */

.admission-portal .admission-primary,
.admission-portal .admission-convert {
  padding: 11px 19px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 750;
  transition: 0.25s ease;
}

.admission-portal .admission-primary:hover:not(:disabled),
.admission-portal .admission-convert:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 15px #19375e20;
}

.admission-portal .admission-secondary {
  border-radius: 9px;
  color: #425873;
  font-weight: 700;
  transition: 0.2s ease;
}

.admission-portal .admission-secondary:hover {
  background: #f0f5fc;
  border-color: #b9cce6;
}

/* NOTIFICATIONS */

.admission-portal .admission-alert {
  padding: 14px 18px;
  border-radius: 11px;
  font-size: 13px;
  box-shadow: 0 4px 14px #19375e08;
}

.admission-portal .admission-alert.error {
  border: 1px solid #f4cece;
}

.admission-portal .admission-alert.success {
  border: 1px solid #c7ead3;
}

/* EMPTY STATES */

.admission-portal .admission-empty {
  padding: 45px 20px;
  color: #8391a5;
  line-height: 1.8;
}

/* RESPONSIVE DESIGN */

@media (max-width: 1150px) {
  .admission-portal .admission-stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .admission-portal .admission-tabs {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 850px) {
  .admission-portal .admission-workspace {
    grid-template-columns: 1fr;
  }

  .admission-portal .admission-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 600px) {
  .admission-portal .admission-content {
    width: 92%;
    padding: 24px 0 40px;
  }

  .admission-portal .admission-topbar {
    padding: 15px 4%;
  }

  .admission-portal .admission-topbar h2 {
    font-size: 17px;
  }

  .admission-portal .admission-heading {
    padding: 20px;
  }

  .admission-portal .admission-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }

  .admission-portal .admission-tab:not(.ai-assistant-tab) {
    min-height: 53px;
    padding: 9px 6px;
    font-size: 11px;
  }

  .admission-portal .ai-assistant-tab {
    min-height: 58px;
    padding: 8px 7px;
    gap: 6px;
  }

  .admission-portal .ai-assistant-icon {
    flex-basis: 29px;
    width: 29px;
    height: 29px;
    border-radius: 8px;
  }

  .admission-portal .ai-sparkle {
    font-size: 19px;
  }

  .admission-portal .ai-assistant-copy {
    gap: 3px;
  }

  .admission-portal .ai-assistant-copy strong {
    font-size: 9px;
  }

  .admission-portal .ai-assistant-copy small {
    font-size: 8px;
  }

  .admission-portal .ai-assistant-arrow {
    flex-basis: 20px;
    width: 20px;
    height: 20px;
    font-size: 13px;
  }

  .admission-portal .admission-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .admission-portal .admission-panel-body {
    padding: 14px;
  }

  .admission-portal .admission-filters {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .admission-portal *,
  .admission-portal *::before,
  .admission-portal *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
      `}</style>

      <header className="admission-topbar">
        <div>
          <h2>Smart Campus · Admissions</h2>
          <p>Admission Officer Workspace</p>
        </div>

        <button className="admission-logout" onClick={onLogout}>
          Logout
        </button>
      </header>

      <main className="admission-content">
        <div className="admission-heading">
          <div>
            <h1>
              {activeTab === "inquiries"
                ? "Admission Inquiries"
                : activeTab === "applications"
                  ? "Admission Applications"
                  : activeTab === "campus"
                    ? "Campus Overview"
                    : activeTab === "placements"
                      ? "Placement & Achievements"
                      : "AI Admission Assistant"}
            </h1>

            <p>
              {activeTab === "campus" ? (
                "Discover the campus and explore academic departments."
              ) : activeTab === "placements" ? (
                "Explore placement trends and student achievement highlights."
              ) : activeTab === "chatbot" ? (
                "Get instant AI-powered guidance about departments and admissions."
              ) : activeTab === "inquiries" ? (
                <>
                  Welcome{user?.full_name ? `, ${user.full_name}` : ""}. Manage
                  student inquiries and follow-ups.
                </>
              ) : (
                <>
                  Welcome{user?.full_name ? `, ${user.full_name}` : ""}. Review
                  applications and manage admission decisions.
                </>
              )}
            </p>
          </div>

          {(activeTab === "inquiries" || activeTab === "applications") && (
            <button
              className="admission-refresh"
              onClick={
                activeTab === "inquiries" ? loadDashboard : loadApplications
              }
              disabled={
                activeTab === "inquiries" ? loading : applicationsLoading
              }
            >
              {activeTab === "inquiries"
                ? loading
                  ? "Refreshing..."
                  : "↻ Refresh"
                : applicationsLoading
                  ? "Refreshing..."
                  : "↻ Refresh"}
            </button>
          )}
        </div>

        {/* MAIN NAVIGATION: FIVE TABS */}

        <nav className="admission-tabs">
          <button
            type="button"
            className={`admission-tab ${activeTab === "inquiries" ? "active" : ""}`}
            onClick={() => changeTab("inquiries")}
          >
            Inquiries ({inquiries.length})
          </button>

          <button
            type="button"
            className={`admission-tab ${activeTab === "applications" ? "active" : ""}`}
            onClick={() => changeTab("applications")}
          >
            Applications ({applications.length})
          </button>

          <button
            type="button"
            className={`admission-tab ${activeTab === "campus" ? "active" : ""}`}
            onClick={() => changeTab("campus")}
          >
            Campus Overview
          </button>

          <button
            type="button"
            className={`admission-tab ${activeTab === "placements" ? "active" : ""}`}
            onClick={() => changeTab("placements")}
          >
            Placement & Achievements
          </button>

          <button
            type="button"
            className={`admission-tab ai-assistant-tab ${
              activeTab === "chatbot" ? "active" : ""
            }`}
            onClick={() => changeTab("chatbot")}
            aria-label="Open AI Admission Assistant"
          >
            <span className="ai-assistant-icon">
              <span className="ai-sparkle">✦</span>
            </span>

            <span className="ai-assistant-copy">
              <strong>AI Admission Assistant</strong>
              <small>Explore admissions with AI</small>
            </span>

            <span className="ai-assistant-arrow">↗</span>
          </button>
        </nav>

        {error && <div className="admission-alert error">{error}</div>}
        {notice && <div className="admission-alert success">{notice}</div>}

        {/* CAMPUS OVERVIEW TAB */}

        {activeTab === "campus" && <CampusExperience />}

        {/* PLACEMENT AND ACHIEVEMENTS TAB */}

        {activeTab === "placements" && <PlacementDashboard />}

        {/* AI ADMISSION CHATBOT TAB */}

        {activeTab === "chatbot" && <AdmissionChatbot token={getToken()} />}

        {/* INQUIRIES TAB */}

        {activeTab === "inquiries" && (
          <>
            <section className="admission-stats">
              {[
                ["Total Inquiries", total],
                ["New", countFor("NEW")],
                ["Contacted", countFor("CONTACTED")],
                ["In Progress", countFor("IN_PROGRESS")],
                ["Visits Scheduled", countFor("VISIT_SCHEDULED")],
                ["Converted", countFor("CONVERTED")],
                ["Closed", countFor("CLOSED")],
              ].map(([label, value]) => (
                <div className="admission-stat" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </section>

            <section className="admission-workspace">
              <div className="admission-panel">
                <div className="admission-panel-header">
                  <h3>Student Inquiry List</h3>
                </div>

                <div className="admission-panel-body">
                  <div className="admission-filters">
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search name, email, phone, program or tracking code"
                    />

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="ALL">All statuses</option>
                      {STATUSES.map((status) => (
                        <option value={status} key={status}>
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loading ? (
                    <div className="admission-empty">Loading inquiries...</div>
                  ) : inquiries.length === 0 ? (
                    <div className="admission-empty">
                      No admission inquiries have been submitted yet.
                    </div>
                  ) : filteredInquiries.length === 0 ? (
                    <div className="admission-empty">
                      No inquiries found for the selected filter.
                    </div>
                  ) : (
                    <div className="admission-table-wrap">
                      <table className="admission-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Program</th>
                            <th>Status</th>
                            <th>Submitted</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredInquiries.map((item) => (
                            <tr
                              key={item.inquiry_id}
                              className={
                                selected?.inquiry_id === item.inquiry_id
                                  ? "selected-row"
                                  : ""
                              }
                              onClick={() => openInquiry(item)}
                            >
                              <td>
                                <strong>{item.student_name}</strong>
                                <div className="admission-muted">
                                  {item.email}
                                </div>
                              </td>
                              <td>{item.program}</td>
                              <td>
                                <span className={statusClass(item.status)}>
                                  {STATUS_LABELS[item.status] || item.status}
                                </span>
                              </td>
                              <td>{formatDate(item.created_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="admission-panel">
                <div className="admission-panel-header">
                  <h3>Inquiry Details</h3>
                </div>

                {!selected ? (
                  <div className="admission-empty">
                    Select an inquiry to view its details and manage follow-ups.
                  </div>
                ) : (
                  <div className="admission-panel-body">
                    {detailLoading && (
                      <p className="admission-muted">
                        Refreshing inquiry details...
                      </p>
                    )}

                    <div className="admission-detail-section">
                      <h4>Student Information</h4>

                      <div className="admission-detail-grid">
                        <div>
                          <span>Student Name</span>
                          <strong>{selected.student_name || "—"}</strong>
                        </div>
                        <div>
                          <span>Tracking Code</span>
                          <strong>{selected.tracking_code || "—"}</strong>
                        </div>
                        <div>
                          <span>Email</span>
                          <strong>{selected.email || "—"}</strong>
                        </div>
                        <div>
                          <span>Phone</span>
                          <strong>{selected.phone || "—"}</strong>
                        </div>
                        <div>
                          <span>Program</span>
                          <strong>{selected.program || "—"}</strong>
                        </div>
                        <div>
                          <span>Qualification</span>
                          <strong>{selected.qualification || "—"}</strong>
                        </div>
                        <div>
                          <span>Submitted</span>
                          <strong>{formatDate(selected.created_at)}</strong>
                        </div>
                      </div>

                      {selected.message && (
                        <div style={{ marginTop: 15 }}>
                          <span className="admission-muted">
                            Student Message
                          </span>
                          <p style={{ fontSize: 13, lineHeight: 1.6 }}>
                            {selected.message}
                          </p>
                        </div>
                      )}
                    </div>

                    <form
                      className="admission-detail-section"
                      onSubmit={updateInquiry}
                    >
                      <h4>Manage Inquiry</h4>

                      <div className="admission-field">
                        <label>Inquiry Status</label>
                        <select
                          value={newStatus}
                          onChange={(e) => setNewStatus(e.target.value)}
                        >
                          {STATUSES.map((status) => (
                            <option value={status} key={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="admission-field">
                        <label>Assigned Officer User ID</label>
                        <input
                          type="number"
                          min="1"
                          value={assignedTo}
                          onChange={(e) => setAssignedTo(e.target.value)}
                          placeholder="Leave empty to unassign"
                        />
                      </div>

                      <button
                        className="admission-primary"
                        type="submit"
                        disabled={saving || detailLoading}
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        className="admission-convert"
                        type="button"
                        onClick={convertInquiry}
                        disabled={
                          saving ||
                          detailLoading ||
                          selected.status === "CONVERTED"
                        }
                      >
                        {selected.status === "CONVERTED"
                          ? "Already Converted"
                          : saving
                            ? "Processing..."
                            : "Convert to Admission"}
                      </button>
                    </form>

                    <form onSubmit={addFollowup}>
                      <div className="admission-detail-section">
                        <h4>Add Follow-up</h4>

                        <div className="admission-field">
                          <label>Follow-up Notes</label>
                          <textarea
                            value={followupNotes}
                            onChange={(e) => setFollowupNotes(e.target.value)}
                            placeholder="Record the discussion, student response or next action..."
                            required
                          />
                        </div>

                        <div className="admission-field">
                          <label>Next Follow-up Date (optional)</label>
                          <input
                            type="datetime-local"
                            value={nextFollowupAt}
                            onChange={(e) => setNextFollowupAt(e.target.value)}
                          />
                        </div>

                        <button
                          className="admission-primary"
                          type="submit"
                          disabled={saving || !followupNotes.trim()}
                        >
                          {saving ? "Saving..." : "Add Follow-up"}
                        </button>
                      </div>
                    </form>

                    <div className="admission-detail-section">
                      <h4>Follow-up History</h4>

                      {Array.isArray(selected.followups) &&
                      selected.followups.length > 0 ? (
                        selected.followups.map((followup) => (
                          <div
                            className="admission-followup"
                            key={followup.followup_id}
                          >
                            <p>{followup.notes}</p>
                            <small>
                              {formatDate(followup.created_at)}
                              {followup.next_followup_at
                                ? ` · Next: ${formatDate(followup.next_followup_at)}`
                                : ""}
                            </small>
                          </div>
                        ))
                      ) : (
                        <p className="admission-muted">
                          No follow-up records available.
                        </p>
                      )}
                    </div>

                    <button
                      className="admission-secondary"
                      onClick={() => setSelected(null)}
                      type="button"
                    >
                      Close Details
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* APPLICATIONS TAB */}

        {activeTab === "applications" && (
          <section className="admission-workspace">
            <div className="admission-panel">
              <div className="admission-panel-header">
                <h3>Admission Application List</h3>
              </div>

              <div className="admission-panel-body">
                <div className="admission-filters">
                  <input
                    value={applicationSearch}
                    onChange={(e) => setApplicationSearch(e.target.value)}
                    placeholder="Search student, email, phone or program"
                  />

                  <select
                    value={applicationStatusFilter}
                    onChange={(e) => setApplicationStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All statuses</option>
                    {APPLICATION_STATUSES.map((status) => (
                      <option value={status} key={status}>
                        {APPLICATION_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>

                {applicationsLoading ? (
                  <div className="admission-empty">
                    Loading admission applications...
                  </div>
                ) : applications.length === 0 ? (
                  <div className="admission-empty">
                    No admission applications are available yet. Convert an
                    inquiry to create its application.
                  </div>
                ) : filteredApplications.length === 0 ? (
                  <div className="admission-empty">
                    No applications found for the selected search or filter.
                  </div>
                ) : (
                  <div className="admission-table-wrap">
                    <table className="admission-table">
                      <thead>
                        <tr>
                          <th>Application</th>
                          <th>Student</th>
                          <th>Program</th>
                          <th>Status</th>
                          <th>Submitted</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredApplications.map((application) => (
                          <tr
                            key={application.application_id}
                            className={
                              selectedApplication?.application_id ===
                              application.application_id
                                ? "selected-row"
                                : ""
                            }
                            onClick={() => openApplication(application)}
                          >
                            <td>
                              <span className="admission-application-number">
                                #{application.application_id}
                              </span>
                            </td>
                            <td>
                              <strong>{application.student_name}</strong>
                              <div className="admission-muted">
                                {application.email}
                              </div>
                            </td>
                            <td>{application.program}</td>
                            <td>
                              <span
                                className={statusClass(
                                  application.application_status,
                                )}
                              >
                                {APPLICATION_STATUS_LABELS[
                                  application.application_status
                                ] || application.application_status}
                              </span>
                            </td>
                            <td>{formatDate(application.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="admission-panel">
              <div className="admission-panel-header">
                <h3>Application Details</h3>
              </div>

              {!selectedApplication ? (
                <div className="admission-empty">
                  Select an application to review its information and update its
                  status.
                </div>
              ) : (
                <div className="admission-panel-body">
                  <div className="admission-detail-section">
                    <h4>Application Information</h4>

                    <div className="admission-detail-grid">
                      <div>
                        <span>Application ID</span>
                        <strong>#{selectedApplication.application_id}</strong>
                      </div>
                      <div>
                        <span>Related Inquiry ID</span>
                        <strong>
                          #{selectedApplication.inquiry_id || "—"}
                        </strong>
                      </div>
                      <div>
                        <span>Student Name</span>
                        <strong>
                          {selectedApplication.student_name || "—"}
                        </strong>
                      </div>
                      <div>
                        <span>Email</span>
                        <strong>{selectedApplication.email || "—"}</strong>
                      </div>
                      <div>
                        <span>Phone</span>
                        <strong>{selectedApplication.phone || "—"}</strong>
                      </div>
                      <div>
                        <span>Program</span>
                        <strong>{selectedApplication.program || "—"}</strong>
                      </div>
                      <div>
                        <span>Qualification</span>
                        <strong>
                          {selectedApplication.qualification || "—"}
                        </strong>
                      </div>
                      <div>
                        <span>Submitted</span>
                        <strong>
                          {formatDate(selectedApplication.created_at)}
                        </strong>
                      </div>
                      <div>
                        <span>Last Updated</span>
                        <strong>
                          {formatDate(selectedApplication.updated_at)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <form
                    className="admission-detail-section"
                    onSubmit={updateApplicationStatus}
                  >
                    <h4>Review Application</h4>

                    <div className="admission-field">
                      <label>Application Status</label>
                      <select
                        value={applicationStatusDraft}
                        onChange={(e) =>
                          setApplicationStatusDraft(e.target.value)
                        }
                      >
                        {APPLICATION_STATUSES.map((status) => (
                          <option value={status} key={status}>
                            {APPLICATION_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      className="admission-primary"
                      type="submit"
                      disabled={
                        saving ||
                        applicationStatusDraft ===
                          selectedApplication.application_status
                      }
                    >
                      {saving ? "Updating..." : "Update Application Status"}
                    </button>
                  </form>

                  <div className="admission-detail-section">
                    <h4>Current Application Status</h4>
                    <span
                      className={statusClass(
                        selectedApplication.application_status,
                      )}
                    >
                      {APPLICATION_STATUS_LABELS[
                        selectedApplication.application_status
                      ] || selectedApplication.application_status}
                    </span>
                  </div>

                  <button
                    className="admission-secondary"
                    type="button"
                    onClick={() => {
                      setSelectedApplication(null);
                      setApplicationStatusDraft("");
                    }}
                  >
                    Close Details
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
