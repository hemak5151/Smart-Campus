import { useMemo, useState } from "react";
import "./AdmissionTools.css";

const initialEligibility = {
  qualification: "12th / PUC",
  stream: "Science",
  physics: true,
  mathematics: true,
  chemistry: true,
  english: true,
  marks: "",
  category: "General",
  entranceExam: "Not appeared",
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

// DEMO VALUES ONLY.
// Replace these with the institution's approved fee schedule
// before presenting the calculator as an official RNSIT fee estimator.
const ROUTE_FEES = {
  KCET: {
    tuition: 95000,
    admission: 5000,
    university: 3000,
  },
  COMEDK: {
    tuition: 180000,
    admission: 7000,
    university: 3000,
  },
  Management: {
    tuition: 350000,
    admission: 10000,
    university: 3000,
  },
};

// Department-specific annual academic charges.
// These are illustrative differences, not verified institutional fees.
const DEPARTMENT_FEES = {
  BDATA: {
    laboratory: 12000,
    technical: 8000,
  },
  CIVIL: {
    laboratory: 10000,
    technical: 5000,
  },
  CENG: {
    laboratory: 12000,
    technical: 8000,
  },
  CSE: {
    laboratory: 12000,
    technical: 10000,
  },
  ECE: {
    laboratory: 14000,
    technical: 8000,
  },
  ISE: {
    laboratory: 12000,
    technical: 9000,
  },
  IT: {
    laboratory: 12000,
    technical: 9000,
  },
  MECH: {
    laboratory: 14000,
    technical: 6000,
  },
};

const COMMON_ANNUAL_FEES = {
  examination: 3000,
  library: 2500,
  books: 5000,
  development: 5000,
  other: 2000,
};

const HOSTEL_ANNUAL_FEE = 90000;

const getDepartmentCode = (name = "") => {
  const value = name.toLowerCase();

  if (value.includes("big data")) return "BDATA";
  if (value.includes("civil")) return "CIVIL";
  if (value.includes("computer engineering")) return "CENG";
  if (value.includes("computer science")) return "CSE";
  if (value.includes("electronics")) return "ECE";
  if (value.includes("information science")) return "ISE";
  if (value.includes("information technology")) return "IT";
  if (value.includes("mechanical")) return "MECH";

  return null;
};

export default function AdmissionTools({ departments = [] }) {
  const [eligibility, setEligibility] = useState(initialEligibility);
  const [eligibilityResult, setEligibilityResult] = useState(null);

  const [department, setDepartment] = useState("");
  const [admissionRoute, setAdmissionRoute] = useState("KCET");
  const [includeHostel, setIncludeHostel] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(true);

  const departmentNames = useMemo(
    () =>
      departments
        .map((item) =>
          typeof item === "string"
            ? item
            : item.department_name || item.name || item.program_name,
        )
        .filter(Boolean),
    [departments],
  );

  const updateEligibility = (field, value) => {
    setEligibility((previous) => ({
      ...previous,
      [field]: value,
    }));
    setEligibilityResult(null);
  };

  const checkEligibility = (event) => {
    event.preventDefault();

    const marks = Number(eligibility.marks);

    if (
      eligibility.marks === "" ||
      Number.isNaN(marks) ||
      marks < 0 ||
      marks > 100
    ) {
      setEligibilityResult({
        type: "error",
        title: "Enter valid marks",
        message: "Enter your aggregate percentage between 0 and 100.",
      });
      return;
    }

    const missingSubjects = [];

    if (!eligibility.physics) missingSubjects.push("Physics");
    if (!eligibility.mathematics) missingSubjects.push("Mathematics");
    if (!eligibility.chemistry) missingSubjects.push("Chemistry");
    if (!eligibility.english) missingSubjects.push("English");

    if (
      eligibility.qualification !== "12th / PUC" ||
      eligibility.stream !== "Science"
    ) {
      setEligibilityResult({
        type: "review",
        title: "Manual eligibility review required",
        message:
          "This preliminary checker is configured for students with a 12th / PUC Science qualification. Please confirm the applicable admission requirements with the institution.",
      });
      return;
    }

    if (missingSubjects.length > 0) {
      setEligibilityResult({
        type: "review",
        title: "Subject requirements need verification",
        message: `The following subjects were not selected: ${missingSubjects.join(
          ", ",
        )}. Confirm the current course-specific subject requirements before applying.`,
      });
      return;
    }

    if (marks < 45) {
      setEligibilityResult({
        type: "review",
        title: "Eligibility needs verification",
        message:
          "Your entered aggregate is below the commonly used 45% general-category reference threshold. Applicable category relaxations and current admission rules must be verified.",
      });
      return;
    }

    setEligibilityResult({
      type: "review",
      title: "Preliminary requirements recorded",
      message:
        "Your entered qualification, subjects and aggregate pass this basic screening. This is not an admission confirmation. Entrance examination, category, counselling and current institutional rules must also be checked.",
    });
  };

  const feeCalculation = useMemo(() => {
    if (!department || !ROUTE_FEES[admissionRoute]) return null;

    const departmentCode = getDepartmentCode(department);
    const route = ROUTE_FEES[admissionRoute];

    if (!departmentCode || !DEPARTMENT_FEES[departmentCode]) {
      return null;
    }

    const departmentCharges = DEPARTMENT_FEES[departmentCode];

    const annualItems = [
      { label: "Tuition fee", amount: route.tuition },
      {
        label: "Laboratory and practical fee",
        amount: departmentCharges.laboratory,
      },
      {
        label: "Technical / department facilities",
        amount: departmentCharges.technical,
      },
      { label: "Examination fee", amount: COMMON_ANNUAL_FEES.examination },
      { label: "Library fee", amount: COMMON_ANNUAL_FEES.library },
      { label: "Books and study materials", amount: COMMON_ANNUAL_FEES.books },
      {
        label: "Development and infrastructure fee",
        amount: COMMON_ANNUAL_FEES.development,
      },
      { label: "Other academic charges", amount: COMMON_ANNUAL_FEES.other },
    ];

    if (includeHostel) {
      annualItems.push({
        label: "Hostel fee",
        amount: HOSTEL_ANNUAL_FEE,
      });
    }

    const annualTotal = annualItems.reduce(
      (total, item) => total + item.amount,
      0,
    );

    const oneTimeItems = [
      { label: "Admission / registration fee", amount: route.admission },
      { label: "University registration fee", amount: route.university },
    ];

    const oneTimeTotal = oneTimeItems.reduce(
      (total, item) => total + item.amount,
      0,
    );

    const years = Array.from({ length: 4 }, (_, index) => ({
      year: index + 1,
      items: annualItems,
      annualTotal,
      oneTimeItems: index === 0 ? oneTimeItems : [],
      oneTimeTotal: index === 0 ? oneTimeTotal : 0,
      total: annualTotal + (index === 0 ? oneTimeTotal : 0),
    }));

    return {
      annualItems,
      annualTotal,
      oneTimeItems,
      oneTimeTotal,
      years,
      total: annualTotal * 4 + oneTimeTotal,
    };
  }, [department, admissionRoute, includeHostel]);

  return (
    <section className="admission-tools">
      <div className="admission-tools-heading">
        <span className="admission-tools-eyebrow">ADMISSION PLANNER</span>
        <h2>Plan your admission</h2>
        <p>
          Review your preliminary eligibility and explore your estimated
          four-year course expenses.
        </p>
      </div>

      <div className="admission-tools-grid">
        <article className="admission-tool-card">
          <div className="admission-tool-icon">✓</div>
          <h3>Eligibility checker</h3>
          <p className="admission-tool-description">
            Enter your academic details for a preliminary eligibility review.
          </p>

          <form onSubmit={checkEligibility}>
            <label>
              Qualification
              <select
                value={eligibility.qualification}
                onChange={(e) =>
                  updateEligibility("qualification", e.target.value)
                }
              >
                <option>12th / PUC</option>
                <option>Diploma</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Academic stream
              <select
                value={eligibility.stream}
                onChange={(e) => updateEligibility("stream", e.target.value)}
              >
                <option>Science</option>
                <option>Commerce</option>
                <option>Arts</option>
                <option>Other</option>
              </select>
            </label>

            <div className="admission-subjects">
              <span className="admission-field-label">Subjects studied</span>

              {["physics", "mathematics", "chemistry", "english"].map(
                (subject) => (
                  <label className="admission-checkbox" key={subject}>
                    <input
                      type="checkbox"
                      checked={eligibility[subject]}
                      onChange={(e) =>
                        updateEligibility(subject, e.target.checked)
                      }
                    />
                    <span>
                      {subject.charAt(0).toUpperCase() + subject.slice(1)}
                    </span>
                  </label>
                ),
              )}
            </div>

            <label>
              Aggregate marks (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="Example: 85"
                value={eligibility.marks}
                onChange={(e) => updateEligibility("marks", e.target.value)}
                required
              />
            </label>

            <label>
              Category
              <select
                value={eligibility.category}
                onChange={(e) => updateEligibility("category", e.target.value)}
              >
                <option>General</option>
                <option>OBC</option>
                <option>SC</option>
                <option>ST</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Entrance examination
              <select
                value={eligibility.entranceExam}
                onChange={(e) =>
                  updateEligibility("entranceExam", e.target.value)
                }
              >
                <option>Not appeared</option>
                <option>KCET</option>
                <option>COMEDK</option>
                <option>JEE</option>
                <option>Other</option>
              </select>
            </label>

            <button className="admission-tool-button" type="submit">
              Check eligibility
            </button>
          </form>

          {eligibilityResult && (
            <div
              className={`admission-result ${eligibilityResult.type}`}
              role="status"
            >
              <strong>{eligibilityResult.title}</strong>
              <p>{eligibilityResult.message}</p>
            </div>
          )}

          <p className="admission-tool-note">
            Indicative screening only. Final eligibility depends on current
            admission rules, entrance examination and counselling.
          </p>
        </article>

        <article className="admission-tool-card admission-fee-card">
          <div className="admission-tool-icon">₹</div>
          <h3>Four-year fee estimator</h3>
          <p className="admission-tool-description">
            Select your department and admission route. The fee breakdown is
            calculated automatically.
          </p>

          <div className="admission-fee-form">
            <label>
              Admission route
              <select
                value={admissionRoute}
                onChange={(e) => setAdmissionRoute(e.target.value)}
              >
                <option value="KCET">KCET</option>
                <option value="COMEDK">COMEDK</option>
                <option value="Management">Management</option>
              </select>
            </label>

            <label>
              Department
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                <option value="">Select department</option>
                {departmentNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label className="admission-checkbox">
              <input
                type="checkbox"
                checked={includeHostel}
                onChange={(e) => setIncludeHostel(e.target.checked)}
              />
              <span>Include estimated hostel charges</span>
            </label>
          </div>

          {feeCalculation ? (
            <>
              <div className="admission-fee-summary">
                <div>
                  <span>Estimated annual fee</span>
                  <strong>{money(feeCalculation.annualTotal)}</strong>
                </div>

                <div>
                  <span>One-time first-year charges</span>
                  <strong>{money(feeCalculation.oneTimeTotal)}</strong>
                </div>

                <div>
                  <span>Course duration</span>
                  <strong>4 years</strong>
                </div>

                <div className="admission-fee-total">
                  <span>Estimated four-year course cost</span>
                  <strong>{money(feeCalculation.total)}</strong>
                </div>
              </div>

              <div className="admission-breakdown-header">
                <h4>Year-wise fee breakdown</h4>
                <button
                  type="button"
                  className="admission-breakdown-toggle"
                  onClick={() => setShowBreakdown((previous) => !previous)}
                >
                  {showBreakdown ? "Hide breakdown" : "View breakdown"}
                </button>
              </div>

              {showBreakdown && (
                <div className="admission-year-breakdown">
                  {feeCalculation.years.map((year) => (
                    <div className="admission-year-card" key={year.year}>
                      <div className="admission-year-heading">
                        <strong>Year {year.year}</strong>
                        <strong>{money(year.total)}</strong>
                      </div>

                      {year.items.map((item) => (
                        <div className="admission-fee-row" key={item.label}>
                          <span>{item.label}</span>
                          <span>{money(item.amount)}</span>
                        </div>
                      ))}

                      {year.oneTimeItems.map((item) => (
                        <div
                          className="admission-fee-row admission-one-time"
                          key={item.label}
                        >
                          <span>{item.label} (one-time)</span>
                          <span>{money(item.amount)}</span>
                        </div>
                      ))}

                      <div className="admission-year-total">
                        <span>Year {year.year} total</span>
                        <strong>{money(year.total)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="admission-tool-note">
                Department: {department} · Route: {admissionRoute}. The estimate
                includes the selected hostel option, if enabled.
              </p>
            </>
          ) : (
            <div className="admission-result review">
              <strong>Select a department</strong>
              <p>
                Choose a department to view its automatic four-year fee
                estimate.
              </p>
            </div>
          )}

          <div className="admission-demo-disclaimer">
            <strong>Illustrative demo fee schedule</strong>
            <p>
              These fixed sample amounts demonstrate the fee calculator. They
              are not verified or approved RNSIT fee amounts. Actual tuition,
              examination, laboratory, university and hostel charges may differ.
              Confirm the official fee structure with the institution before
              making payment.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
