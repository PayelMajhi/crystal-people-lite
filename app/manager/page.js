
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function ManagerPage() {
  const [employees, setEmployees] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [employeeCode, setEmployeeCode] = useState("");
  const [quality, setQuality] = useState(3);
  const [attendance, setAttendance] = useState(3);
  const [teamwork, setTeamwork] = useState(3);
  const [comment, setComment] = useState("");

  const [message, setMessage] = useState("Loading dashboard...");
  const [saving, setSaving] = useState(false);

  const [aiEmployeeCode, setAiEmployeeCode] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setMessage("Loading dashboard...");

    const { data: employeeData, error: employeeError } =
      await supabase
        .from("employees")
        .select("*")
        .order("full_name");

    if (employeeError) {
      setMessage("Employee error: " + employeeError.message);
      return;
    }

    const { data: reviewData, error: reviewError } =
      await supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

    if (reviewError) {
      setMessage("Review error: " + reviewError.message);
      return;
    }

    setEmployees(employeeData || []);
    setReviews(reviewData || []);

    if (employeeData?.length > 0) {
      setEmployeeCode((current) =>
        current || employeeData[0].employee_code
      );

      setAiEmployeeCode((current) =>
        current || employeeData[0].employee_code
      );
    }

    setMessage("");
  }

  async function submitReview(event) {
    event.preventDefault();
    setMessage("");

    if (!employeeCode) {
      setMessage("Please select an employee.");
      return;
    }

    if (!comment.trim()) {
      setMessage("Please enter manager feedback.");
      return;
    }

    setSaving(true);

    const today = new Date();
    const month = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-01`;

    const { error } = await supabase.from("reviews").insert({
      employee_code: employeeCode,
      output_quality: quality,
      attendance: attendance,
      teamwork: teamwork,
      comment: comment.trim(),
      review_month: month,
    });

    if (error) {
      setMessage("Submission error: " + error.message);
    } else {
      setQuality(3);
      setAttendance(3);
      setTeamwork(3);
      setComment("");

      await loadData();
      setMessage("Review submitted successfully!");
    }

    setSaving(false);
  }

  async function generateAIAnalysis() {
    setAiError("");
    setAiAnalysis("");

    if (!aiEmployeeCode) {
      setAiError("Please select an employee for AI analysis.");
      return;
    }

    const selectedEmployee = employees.find(
      (employee) => employee.employee_code === aiEmployeeCode
    );

    if (!selectedEmployee) {
      setAiError("Selected employee was not found.");
      return;
    }

    const employeeReviews = reviews
      .filter((review) => review.employee_code === aiEmployeeCode)
      .sort(
        (a, b) =>
          new Date(b.review_month) - new Date(a.review_month)
      )
      .slice(0, 3);

    if (employeeReviews.length === 0) {
      setAiError(
        "No performance reviews are available for this employee yet."
      );
      return;
    }

    setAiLoading(true);

    try {
      const response = await fetch("/api/ai-performance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeName: selectedEmployee.full_name,
          employeeCode: selectedEmployee.employee_code,
          reviews: employeeReviews,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Unable to generate AI performance analysis."
        );
      }

      setAiAnalysis(
        result.analysis || "No analysis was returned by Gemini."
      );
    } catch (error) {
      console.error("AI analysis error:", error);
      setAiError(
        error.message || "Something went wrong while generating the report."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("role");
    localStorage.removeItem("userName");
  }

  function employeeName(code) {
    const employee = employees.find(
      (item) => item.employee_code === code
    );
    return employee?.full_name || code;
  }

  function reviewAverage(review) {
    return (
      (
        Number(review.output_quality) +
        Number(review.attendance) +
        Number(review.teamwork)
      ) / 3
    ).toFixed(1);
  }

  const average =
    reviews.length > 0
      ? (
          reviews.reduce(
            (sum, review) =>
              sum +
              Number(review.output_quality) +
              Number(review.attendance) +
              Number(review.teamwork),
            0
          ) /
          (reviews.length * 3)
        ).toFixed(1)
      : "0.0";

  if (message === "Loading dashboard...") {
    return <div className="loading-screen">Loading manager workspace...</div>;
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <div>
            <h2>Crystal</h2>
            <span>PEOPLE</span>
          </div>
        </div>

        <p className="menu-heading">WORKSPACE</p>

        <a href="#overview" className="menu-item active">
          <span>▦</span> Dashboard
        </a>

        <a href="#employees" className="menu-item">
          <span>♙</span> Employees
        </a>

        <a href="#review-form" className="menu-item">
          <span>✎</span> Performance Reviews
        </a>

        <a href="#recent-reviews" className="menu-item">
          <span>▤</span> Review History
        </a>

        <a href="#ai-analysis" className="menu-item">
          <span>✧</span> AI Insights
        </a>

        <div className="sidebar-bottom">
          <div className="manager-profile">
            <div className="avatar">M</div>
            <div>
              <strong>Manager</strong>
              <small>Administrator</small>
            </div>
          </div>

          <Link href="/" className="logout" onClick={logout}>
            ↪ Logout
          </Link>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Overview</p>
            <h1>Manager Dashboard</h1>
            <p className="welcome">
              Monitor your team performance and progress.
            </p>
          </div>

          <div className="topbar-right">
            <div className="today">
              <span>●</span> HR Management
            </div>
            <div className="avatar">M</div>
          </div>
        </header>

        {message && (
          <div
            className={`alert ${
              message.toLowerCase().includes("error") ||
              message.toLowerCase().includes("submission error")
                ? "error"
                : "success"
            }`}
          >
            {message}
          </div>
        )}

        <section id="overview" className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <div>
                <p>Total Employees</p>
                <h2>{employees.length}</h2>
              </div>
              <div className="stat-icon blue">♙</div>
            </div>
            <span className="stat-description">
              Registered team members
            </span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div>
                <p>Total Reviews</p>
                <h2>{reviews.length}</h2>
              </div>
              <div className="stat-icon purple">▤</div>
            </div>
            <span className="stat-description">
              Performance reviews submitted
            </span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div>
                <p>Average Performance</p>
                <h2>{average}<small>/5</small></h2>
              </div>
              <div className="stat-icon green">★</div>
            </div>
            <span className="stat-description">
              Average across all review scores
            </span>
          </div>
        </section>

        <section id="employees" className="panel">
          <div className="panel-heading">
            <div>
              <h2>Employee Directory</h2>
              <p>Registered members of your organization</p>
            </div>
            <span className="count-badge">
              {employees.length} Employees
            </span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>EMPLOYEE ID</th>
                  <th>DEPARTMENT</th>
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.employee_code}>
                    <td>
                      <div className="employee-cell">
                        <div className="employee-avatar">
                          {(employee.full_name || "E").charAt(0)}
                        </div>
                        <strong>{employee.full_name}</strong>
                      </div>
                    </td>
                    <td>{employee.employee_code}</td>
                    <td>
                      <span className="department">
                        {employee.department || "Not specified"}
                      </span>
                    </td>
                  </tr>
                ))}

                {employees.length === 0 && (
                  <tr>
                    <td colSpan="3">No employees found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section id="ai-analysis" className="panel">
          <div className="panel-heading">
            <div>
              <h2>AI Performance Insights</h2>
              <p>
                Generate an HR analysis from the employees latest three reviews.
              </p>
            </div>
            <span className="form-icon">✧</span>
          </div>

          <div className="form-group">
            <label>Select Employee for AI Analysis</label>
            <select
              value={aiEmployeeCode}
              onChange={(event) => {
                setAiEmployeeCode(event.target.value);
                setAiAnalysis("");
                setAiError("");
              }}
            >
              <option value="">Choose an employee</option>
              {employees.map((employee) => (
                <option
                  key={employee.employee_code}
                  value={employee.employee_code}
                >
                  {employee.full_name} ({employee.employee_code})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="submit-button"
            onClick={generateAIAnalysis}
            disabled={aiLoading || !aiEmployeeCode}
          >
            {aiLoading
              ? "Generating AI Report..."
              : "Generate AI Performance Report →"}
          </button>

          {aiError && (
            <div className="alert error ai-message">{aiError}</div>
          )}

          {aiAnalysis && (
            <div className="ai-report">
              <div className="ai-report-heading">
                <h3>HR Performance Analysis Report</h3>
                <span>Powered by Gemini AI</span>
              </div>
              <pre className="ai-result">{aiAnalysis}</pre>
            </div>
          )}
        </section>

        <section id="review-form" className="panel">
          <div className="panel-heading">
            <div>
              <h2>Create Performance Review</h2>
              <p>Evaluate employee performance for this month</p>
            </div>
            <span className="form-icon">✎</span>
          </div>

          <form onSubmit={submitReview}>
            <div className="form-group">
              <label>Select Employee</label>
              <select
                value={employeeCode}
                onChange={(event) => setEmployeeCode(event.target.value)}
                required
              >
                <option value="">Choose an employee</option>
                {employees.map((employee) => (
                  <option
                    key={employee.employee_code}
                    value={employee.employee_code}
                  >
                    {employee.full_name} ({employee.employee_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="rating-grid">
              <RatingInput
                label="Output Quality"
                value={quality}
                onChange={setQuality}
              />

              <RatingInput
                label="Attendance"
                value={attendance}
                onChange={setAttendance}
              />

              <RatingInput
                label="Teamwork"
                value={teamwork}
                onChange={setTeamwork}
              />
            </div>

            <div className="form-group">
              <label>Manager Feedback</label>
              <textarea
                rows="5"
                placeholder="Write constructive feedback about the employee's performance..."
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving || employees.length === 0}
              className="submit-button"
            >
              {saving ? "Submitting Review..." : "Submit Performance Review →"}
            </button>
          </form>
        </section>

        <section id="recent-reviews" className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Performance Reviews</h2>
              <p>Latest employee evaluation records</p>
            </div>
            <span className="count-badge">{reviews.length} Reviews</span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>QUALITY</th>
                  <th>ATTENDANCE</th>
                  <th>TEAMWORK</th>
                  <th>AVERAGE</th>
                  <th>FEEDBACK</th>
                </tr>
              </thead>

              <tbody>
                {reviews.map((review) => (
                  <tr key={review.id}>
                    <td>
                      <strong>{employeeName(review.employee_code)}</strong>
                    </td>
                    <td>{review.output_quality}/5</td>
                    <td>{review.attendance}/5</td>
                    <td>{review.teamwork}/5</td>
                    <td>
                      <span className="score">
                        {reviewAverage(review)}/5
                      </span>
                    </td>
                    <td className="feedback-cell">
                      {review.comment || "No feedback"}
                    </td>
                  </tr>
                ))}

                {reviews.length === 0 && (
                  <tr>
                    <td colSpan="6">No reviews available yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer>
          © 2026 Crystal People Lite | Employee Performance Management
        </footer>
      </main>
    </div>
  );
}

function RatingInput({ label, value, onChange }) {
  return (
    <div className="rating-box">
      <label>{label} — {value}/5</label>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {[1, 2, 3, 4, 5].map((number) => (
          <option key={number} value={number}>
            {number} - {
              ["Poor", "Below Average", "Average", "Good", "Excellent"][
                number - 1
              ]
            }
          </option>
        ))}
      </select>
    </div>
  );
}
