import { useEffect, useState } from "react";
import "./StudentAdmission.css";
import AdmissionTools from "./admission/AdmissionTools";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const initialForm = {
  student_name: "",
  email: "",
  phone: "",
  program: "",
  qualification: "",
  message: "",
};

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function StudentAdmission({ onBack }) {
  const [activeTab, setActiveTab] = useState("submit");
  const [form, setForm] = useState(initialForm);

  const [trackingForm, setTrackingForm] = useState({
    tracking_code: "",
    email: "",
  });

  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [success, setSuccess] = useState(null);
  const [inquiry, setInquiry] = useState(null);
  const [error, setError] = useState("");

  // Load active departments for admission and admission tools.
  useEffect(() => {
    const controller = new AbortController();

    async function loadDepartments() {
      try {
        setDepartmentsLoading(true);
        setDepartmentsError("");

        const response = await fetch(
          `${API_BASE}/departments/admission-options`,
          { signal: controller.signal },
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.detail ||
              data.message ||
              "Unable to load available departments.",
          );
        }

        setDepartments(Array.isArray(data.departments) ? data.departments : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setDepartmentsError(
            err.message || "Unable to load available departments.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setDepartmentsLoading(false);
        }
      }
    }

    loadDepartments();

    return () => controller.abort();
  }, []);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateTrackingForm(event) {
    const { name, value } = event.target;
    setTrackingForm((current) => ({ ...current, [name]: value }));
  }

  function changeTab(tab) {
    setActiveTab(tab);
    setError("");
    setSuccess(null);
    setInquiry(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess(null);

    try {
      const response = await fetch(`${API_BASE}/admissions/inquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          student_name: form.student_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          program: form.program,
          qualification: form.qualification.trim() || null,
          message: form.message.trim() || null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map((item) => item.msg).join(", ")
          : data.detail;

        throw new Error(
          detail ||
            data.message ||
            "Unable to submit your inquiry. Please try again.",
        );
      }

      setSuccess({
        trackingCode: data.tracking_code,
        message:
          data.message ||
          "Your admission inquiry has been submitted successfully.",
      });

      setForm(initialForm);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(event) {
    event.preventDefault();
    setTracking(true);
    setError("");
    setInquiry(null);

    const code = trackingForm.tracking_code.trim();
    const email = trackingForm.email.trim();

    try {
      const response = await fetch(
        `${API_BASE}/admissions/track/${encodeURIComponent(code)}?email=${encodeURIComponent(email)}`,
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map((item) => item.msg).join(", ")
          : data.detail;

        throw new Error(
          detail || data.message || "No inquiry was found with these details.",
        );
      }

      setInquiry(data);
    } catch (err) {
      setError(
        err.message || "Unable to retrieve your inquiry. Please try again.",
      );
    } finally {
      setTracking(false);
    }
  }

  const statusClass = (status) =>
    String(status || "NEW")
      .toLowerCase()
      .replaceAll("_", "-");

  return (
    <div className="admission-page">
      <header className="admission-header">
        <div className="admission-header-inner">
          <button
            type="button"
            className="admission-brand"
            onClick={() => changeTab("submit")}
            aria-label="Smart Campus Admissions home"
          >
            <span className="brand-mark">
              <span>SC</span>
            </span>
            <span className="brand-copy">
              <strong>Smart Campus</strong>
              <small>ADMISSIONS PORTAL</small>
            </span>
          </button>

          <div className="header-right">
            <span className="header-status">
              <span className="status-dot" />
              Admissions open
            </span>

            <button
              type="button"
              className="back-login-button"
              onClick={onBack}
            >
              <span aria-hidden="true">←</span>
              Back to Login
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="admission-hero">
          <div className="hero-pattern hero-pattern-one" />
          <div className="hero-pattern hero-pattern-two" />

          <div className="admission-hero-inner">
            <div className="hero-content">
              <div className="hero-eyebrow">
                <span className="eyebrow-line" />
                YOUR FUTURE STARTS HERE
              </div>

              <h1>
                Take the first step
                <br />
                towards your <span>future.</span>
              </h1>

              <p>
                Every great journey begins with a decision. Tell us about
                yourself and take the first step towards becoming part of the
                Smart Campus community.
              </p>

              <div className="hero-highlights">
                <div className="hero-highlight">
                  <span className="highlight-icon">✦</span>
                  <span>Explore your potential</span>
                </div>
                <div className="hero-highlight">
                  <span className="highlight-icon">✦</span>
                  <span>Build your future</span>
                </div>
              </div>
            </div>

            <div className="hero-visual" aria-hidden="true">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />

              <div className="visual-main-card">
                <div className="visual-cap">✦</div>
                <div className="visual-card-title">
                  Your journey
                  <br />
                  begins here.
                </div>
                <div className="visual-card-line" />
                <div className="visual-card-caption">
                  LEARN · GROW · ACHIEVE
                </div>
              </div>

              <div className="visual-floating visual-floating-top">
                <span>✧</span>
                <div>
                  <strong>Dream big.</strong>
                  <small>Start today.</small>
                </div>
              </div>

              <div className="visual-floating visual-floating-bottom">
                <span>✓</span>
                <div>
                  <strong>One step closer</strong>
                  <small>To your ambitions</small>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-bottom-label">
            <span>SMART CAMPUS</span>
            <span className="hero-bottom-divider" />
            <span>ADMISSIONS 2026–27</span>
          </div>
        </section>

        <section className="admission-workspace">
          <div className="workspace-heading">
            <div>
              <span className="section-kicker">ADMISSION SERVICES</span>
              <h2>How can we help you?</h2>
              <p>
                Submit an inquiry, track your admission progress, or plan your
                eligibility and course expenses.
              </p>
            </div>

            <div className="workspace-step">
              <span className="step-number">01</span>
              <span>GET STARTED</span>
            </div>
          </div>

          <div
            className="admission-tabs"
            role="tablist"
            aria-label="Admission services"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "submit"}
              className={`admission-tab ${activeTab === "submit" ? "active" : ""}`}
              onClick={() => changeTab("submit")}
            >
              <span className="tab-icon">✎</span>
              <span className="tab-copy">
                <strong>Submit an inquiry</strong>
                <small>I'm interested in joining</small>
              </span>
              <span className="tab-arrow">↗</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "track"}
              className={`admission-tab ${activeTab === "track" ? "active" : ""}`}
              onClick={() => changeTab("track")}
            >
              <span className="tab-icon track-icon">⌕</span>
              <span className="tab-copy">
                <strong>Track my inquiry</strong>
                <small>I have already submitted</small>
              </span>
              <span className="tab-arrow">↗</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tools"}
              className={`admission-tab ${activeTab === "tools" ? "active" : ""}`}
              onClick={() => changeTab("tools")}
            >
              <span className="tab-icon">✧</span>
              <span className="tab-copy">
                <strong>Eligibility & Fees</strong>
                <small>Plan your admission</small>
              </span>
              <span className="tab-arrow">↗</span>
            </button>
          </div>

          {activeTab === "tools" ? (
            <div className="admission-form-card">
              <AdmissionTools departments={departments} />
            </div>
          ) : (
            <div className="admission-form-card">
              {activeTab === "submit" ? (
                <>
                  <div className="form-card-heading">
                    <div className="form-heading-icon">✦</div>
                    <div>
                      <span className="section-kicker">
                        LET'S GET TO KNOW YOU
                      </span>
                      <h3>Admission inquiry form</h3>
                      <p>
                        Share your details and our admission team will connect
                        with you.
                      </p>
                    </div>
                  </div>

                  {success ? (
                    <div className="admission-success">
                      <div className="success-icon">✓</div>
                      <span className="section-kicker">INQUIRY RECEIVED</span>
                      <h3>You're one step closer!</h3>
                      <p>{success.message}</p>

                      {success.trackingCode && (
                        <div className="tracking-code-panel">
                          <span>Your inquiry tracking code</span>
                          <strong>{success.trackingCode}</strong>
                          <button
                            type="button"
                            onClick={() =>
                              navigator.clipboard?.writeText(
                                success.trackingCode,
                              )
                            }
                          >
                            Copy code
                          </button>
                        </div>
                      )}

                      <p className="success-note">
                        Keep this tracking code and your email address safe. You
                        will need both to check your inquiry status.
                      </p>

                      <button
                        type="button"
                        className="primary-action"
                        onClick={() => {
                          setTrackingForm({
                            tracking_code: success.trackingCode || "",
                            email: "",
                          });
                          changeTab("track");
                        }}
                      >
                        Track your inquiry <span>→</span>
                      </button>

                      <button
                        type="button"
                        className="text-action"
                        onClick={() => {
                          setSuccess(null);
                          setError("");
                        }}
                      >
                        Submit another inquiry
                      </button>
                    </div>
                  ) : (
                    <form className="admission-form" onSubmit={handleSubmit}>
                      {error && (
                        <div className="form-alert error-alert" role="alert">
                          <span>!</span>
                          {error}
                        </div>
                      )}

                      <div className="form-grid">
                        <div className="form-field">
                          <label htmlFor="student_name">
                            Student full name <span>*</span>
                          </label>
                          <input
                            id="student_name"
                            name="student_name"
                            type="text"
                            placeholder="Enter your full name"
                            value={form.student_name}
                            onChange={updateForm}
                            maxLength={150}
                            autoComplete="name"
                            required
                          />
                        </div>

                        <div className="form-field">
                          <label htmlFor="email">
                            Email address <span>*</span>
                          </label>
                          <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={updateForm}
                            maxLength={255}
                            autoComplete="email"
                            required
                          />
                        </div>

                        <div className="form-field">
                          <label htmlFor="phone">
                            Phone number <span>*</span>
                          </label>
                          <input
                            id="phone"
                            name="phone"
                            type="tel"
                            placeholder="Enter your contact number"
                            value={form.phone}
                            onChange={updateForm}
                            maxLength={20}
                            autoComplete="tel"
                            required
                          />
                        </div>

                        <div className="form-field">
                          <label htmlFor="program">
                            Interested department <span>*</span>
                          </label>

                          <select
                            id="program"
                            name="program"
                            value={form.program}
                            onChange={updateForm}
                            required
                            disabled={
                              departmentsLoading ||
                              !!departmentsError ||
                              departments.length === 0
                            }
                          >
                            <option value="">
                              {departmentsLoading
                                ? "Loading departments..."
                                : departmentsError
                                  ? "Departments unavailable"
                                  : departments.length === 0
                                    ? "No departments available"
                                    : "Select your interested department"}
                            </option>

                            {departments.map((department) => (
                              <option
                                key={department.department_id}
                                value={department.department_name}
                              >
                                {department.department_name}
                              </option>
                            ))}
                          </select>

                          {departmentsError && (
                            <p className="department-error" role="alert">
                              {departmentsError}
                            </p>
                          )}
                        </div>

                        <div className="form-field full-width">
                          <label htmlFor="qualification">
                            Current qualification
                            <span className="optional-label">OPTIONAL</span>
                          </label>
                          <input
                            id="qualification"
                            name="qualification"
                            type="text"
                            placeholder="e.g. 12th / PUC / Diploma"
                            value={form.qualification}
                            onChange={updateForm}
                            maxLength={150}
                          />
                        </div>

                        <div className="form-field full-width">
                          <label htmlFor="message">
                            Your question or message
                            <span className="optional-label">OPTIONAL</span>
                          </label>
                          <textarea
                            id="message"
                            name="message"
                            placeholder="Tell us what you'd like to know about admissions..."
                            value={form.message}
                            onChange={updateForm}
                            rows={4}
                          />
                        </div>
                      </div>

                      <div className="form-bottom">
                        <p>
                          <span className="required-star">*</span>
                          Required fields
                        </p>

                        <button
                          type="submit"
                          className="primary-action"
                          disabled={
                            submitting ||
                            departmentsLoading ||
                            departments.length === 0 ||
                            !!departmentsError
                          }
                        >
                          {submitting ? "Submitting..." : "Submit inquiry"}
                          <span>{submitting ? "…" : "→"}</span>
                        </button>
                      </div>

                      <div className="privacy-note">
                        <span>◈</span>
                        Your information will only be used by the Smart Campus
                        admissions team to respond to your inquiry.
                      </div>
                    </form>
                  )}
                </>
              ) : (
                <>
                  <div className="form-card-heading">
                    <div className="form-heading-icon">⌕</div>
                    <div>
                      <span className="section-kicker">
                        YOUR APPLICATION JOURNEY
                      </span>
                      <h3>Track your inquiry</h3>
                      <p>
                        Enter the tracking code received after submission and
                        the email address used in your inquiry.
                      </p>
                    </div>
                  </div>

                  <form className="tracking-form" onSubmit={handleTrack}>
                    {error && (
                      <div className="form-alert error-alert" role="alert">
                        <span>!</span>
                        {error}
                      </div>
                    )}

                    <div className="form-grid">
                      <div className="form-field full-width">
                        <label htmlFor="tracking_code">
                          Inquiry tracking code <span>*</span>
                        </label>
                        <input
                          id="tracking_code"
                          name="tracking_code"
                          type="text"
                          placeholder="Enter your tracking code"
                          value={trackingForm.tracking_code}
                          onChange={updateTrackingForm}
                          required
                        />
                      </div>

                      <div className="form-field full-width">
                        <label htmlFor="tracking_email">
                          Registered email address <span>*</span>
                        </label>
                        <input
                          id="tracking_email"
                          name="email"
                          type="email"
                          placeholder="Enter the email used in your inquiry"
                          value={trackingForm.email}
                          onChange={updateTrackingForm}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-bottom">
                      <p>
                        <span className="required-star">*</span>
                        Both details are required
                      </p>

                      <button
                        type="submit"
                        className="primary-action"
                        disabled={tracking}
                      >
                        {tracking ? "Checking..." : "Check status"}
                        <span>{tracking ? "…" : "→"}</span>
                      </button>
                    </div>
                  </form>

                  {inquiry && (
                    <div className="inquiry-result">
                      <div className="result-topline">
                        <div>
                          <span className="section-kicker">
                            INQUIRY DETAILS
                          </span>
                          <h3>Inquiry found</h3>
                        </div>

                        <span
                          className={`inquiry-status ${statusClass(inquiry.status)}`}
                        >
                          {String(inquiry.status || "NEW").replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="result-code">
                        <span>TRACKING CODE</span>
                        <strong>
                          {inquiry.tracking_code || trackingForm.tracking_code}
                        </strong>
                      </div>

                      <div className="result-details">
                        <div>
                          <span>Student name</span>
                          <strong>{inquiry.student_name || "—"}</strong>
                        </div>

                        <div>
                          <span>Interested department</span>
                          <strong>{inquiry.program || "—"}</strong>
                        </div>

                        <div>
                          <span>Submitted on</span>
                          <strong>{formatDate(inquiry.created_at)}</strong>
                        </div>
                      </div>

                      <div className="result-message">
                        <span className="result-message-icon">i</span>
                        <p>
                          Your inquiry status is shown above. Please keep your
                          tracking code for future reference.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="admission-help">
            <div className="help-icon">?</div>
            <div>
              <strong>Need assistance?</strong>
              <p>
                Having trouble submitting or tracking your inquiry? Please
                contact the Smart Campus admissions team.
              </p>
            </div>
            <span className="help-decoration">✦</span>
          </div>
        </section>
      </main>

      <footer className="admission-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-brand-mark">SC</span>
            <div>
              <strong>Smart Campus</strong>
              <small>Integrated Campus Management</small>
            </div>
          </div>

          <p>© {new Date().getFullYear()} Smart Campus. All rights reserved.</p>

          <button type="button" onClick={onBack}>
            Return to login <span>→</span>
          </button>
        </div>
      </footer>
    </div>
  );
}

export default StudentAdmission;
