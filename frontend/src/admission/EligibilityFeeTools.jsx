import { useMemo, useState } from "react";
import "./EligibilityFeeTools.css";

const INITIAL_PROFILE = {
  qualification: "12th / PUC",
  physics: "",
  chemistry: "",
  mathematics: "",
  entranceRoute: "KCET",
  entranceScore: "",
};

const INITIAL_FEES = {
  tuition: "",
  admission: "",
  university: "",
  examination: "",
  other: "",
  hostel: "",
  includeHostel: false,
};

const FEE_FIELDS = [
  ["tuition", "Tuition fee"],
  ["admission", "Admission and registration"],
  ["university", "University charges"],
  ["examination", "Examination fee"],
  ["other", "Other mandatory charges"],
];

const formatINR = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

function EligibilityFeeTools({ departments = [] }) {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [fees, setFees] = useState(INITIAL_FEES);
  const [checked, setChecked] = useState(false);

  const [department, setDepartment] = useState("");

  const marks = useMemo(() => {
    const values = [profile.physics, profile.chemistry, profile.mathematics];

    if (values.some((value) => value === "")) return null;

    const numbers = values.map(Number);

    if (
      numbers.some(
        (value) => !Number.isFinite(value) || value < 0 || value > 100,
      )
    ) {
      return null;
    }

    return numbers.reduce((sum, value) => sum + value, 0) / 3;
  }, [profile]);

  const feeBreakdown = useMemo(() => {
    const items = FEE_FIELDS.map(([key, label]) => ({
      key,
      label,
      amount: Number(fees[key]) || 0,
    }));

    if (fees.includeHostel) {
      items.push({
        key: "hostel",
        label: "Hostel fee",
        amount: Number(fees.hostel) || 0,
      });
    }

    return {
      items,
      total: items.reduce((sum, item) => sum + item.amount, 0),
    };
  }, [fees]);

  const updateProfile = (event) => {
    const { name, value } = event.target;
    setProfile((previous) => ({ ...previous, [name]: value }));
    setChecked(false);
  };

  const updateFees = (event) => {
    const { name, value, type, checked: isChecked } = event.target;

    setFees((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? isChecked : value,
    }));
  };

  const checkProfile = (event) => {
    event.preventDefault();
    setChecked(true);
  };

  const departmentName = (item) =>
    typeof item === "string"
      ? item
      : item.department_name || item.name || item.department_code;

  return (
    <section className="eligibility-fee-workspace">
      <div className="eft-heading">
        <div>
          <span className="eft-eyebrow">ADMISSION PLANNING</span>
          <h2>Eligibility & Fee Estimator</h2>
          <p>
            Review your academic profile and prepare an indicative
            admission-cost estimate.
          </p>
        </div>
        <div className="eft-heading-icon">₹</div>
      </div>

      <div className="eft-grid">
        <section className="eft-card">
          <div className="eft-card-heading">
            <span className="eft-step">01</span>
            <div>
              <h3>Academic eligibility profile</h3>
              <p>Enter your qualification and academic marks.</p>
            </div>
          </div>

          <form onSubmit={checkProfile}>
            <label>
              Qualifying examination
              <select
                name="qualification"
                value={profile.qualification}
                onChange={updateProfile}
              >
                <option>12th / PUC</option>
                <option>Diploma</option>
                <option>Other equivalent qualification</option>
              </select>
            </label>

            <label>
              Preferred department
              <select
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value);
                  setChecked(false);
                }}
              >
                <option value="">Select a department</option>
                {departments.map((item, index) => {
                  const name = departmentName(item);
                  return (
                    <option
                      key={item.department_id || name || index}
                      value={name}
                    >
                      {name}
                    </option>
                  );
                })}
              </select>
            </label>

            <div className="eft-field-heading">
              <strong>Subject marks</strong>
              <span>Enter marks out of 100</span>
            </div>

            <div className="eft-marks-grid">
              {[
                ["physics", "Physics"],
                ["chemistry", "Chemistry"],
                ["mathematics", "Mathematics"],
              ].map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    type="number"
                    name={name}
                    min="0"
                    max="100"
                    step="0.01"
                    value={profile[name]}
                    onChange={updateProfile}
                    placeholder="0–100"
                    required
                  />
                </label>
              ))}
            </div>

            <label>
              Admission entrance route
              <select
                name="entranceRoute"
                value={profile.entranceRoute}
                onChange={updateProfile}
              >
                <option value="KCET">KCET</option>
                <option value="COMEDK">COMEDK</option>
                <option value="JEE">JEE</option>
                <option value="Management">Management quota</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label>
              Entrance exam score / rank (optional)
              <input
                type="text"
                name="entranceScore"
                value={profile.entranceScore}
                onChange={updateProfile}
                placeholder="Enter your score or rank"
              />
            </label>

            <button className="eft-primary-button" type="submit">
              Review my profile
            </button>
          </form>

          {checked && (
            <div className="eft-result">
              <span className="eft-result-label">PROFILE REVIEW</span>
              <h4>Academic profile recorded</h4>

              <div className="eft-result-stat">
                <span>PCM aggregate</span>
                <strong>
                  {marks === null ? "Not available" : `${marks.toFixed(2)}%`}
                </strong>
              </div>

              <div className="eft-result-stat">
                <span>Preferred department</span>
                <strong>{department || "Not selected"}</strong>
              </div>

              <div className="eft-result-stat">
                <span>Admission route</span>
                <strong>{profile.entranceRoute}</strong>
              </div>

              <p>
                This is a preliminary profile review, not an official
                eligibility decision. Final eligibility depends on the
                applicable admission authority rules, category, entrance
                requirements and the college's current admission criteria.
              </p>
            </div>
          )}
        </section>

        <section className="eft-card">
          <div className="eft-card-heading">
            <span className="eft-step">02</span>
            <div>
              <h3>Fee estimator</h3>
              <p>Enter the fee amounts provided by the admissions office.</p>
            </div>
          </div>

          <div className="eft-fee-fields">
            {FEE_FIELDS.map(([key, label]) => (
              <label key={key}>
                {label}
                <div className="eft-currency-input">
                  <span>₹</span>
                  <input
                    type="number"
                    name={key}
                    min="0"
                    step="1"
                    value={fees[key]}
                    onChange={updateFees}
                    placeholder="Enter amount"
                  />
                </div>
              </label>
            ))}
          </div>

          <label className="eft-hostel-toggle">
            <input
              type="checkbox"
              name="includeHostel"
              checked={fees.includeHostel}
              onChange={updateFees}
            />
            Include hostel charges
          </label>

          {fees.includeHostel && (
            <label className="eft-hostel-field">
              Hostel fee
              <div className="eft-currency-input">
                <span>₹</span>
                <input
                  type="number"
                  name="hostel"
                  min="0"
                  step="1"
                  value={fees.hostel}
                  onChange={updateFees}
                  placeholder="Enter hostel amount"
                />
              </div>
            </label>
          )}

          <div className="eft-estimate">
            <span>Estimated total</span>
            <strong>{formatINR(feeBreakdown.total)}</strong>
            <small>
              Based only on the amounts entered above. This is not an official
              college fee quotation.
            </small>
          </div>

          <div className="eft-breakdown">
            <h4>Cost breakdown</h4>
            {feeBreakdown.items.map((item) => (
              <div className="eft-breakdown-row" key={item.key}>
                <span>{item.label}</span>
                <strong>{formatINR(item.amount)}</strong>
              </div>
            ))}
            <div className="eft-breakdown-total">
              <span>Total payable estimate</span>
              <strong>{formatINR(feeBreakdown.total)}</strong>
            </div>
          </div>

          <button
            type="button"
            className="eft-secondary-button"
            onClick={() => setFees(INITIAL_FEES)}
          >
            Reset fee estimate
          </button>
        </section>
      </div>

      <div className="eft-disclaimer">
        <strong>Important admission information</strong>
        <p>
          Eligibility and fee amounts must be confirmed using the latest
          official admission notification and fee structure. The figures
          displayed here are user-entered estimates and are not verified
          institutional data.
        </p>
      </div>
    </section>
  );
}

export default EligibilityFeeTools;
