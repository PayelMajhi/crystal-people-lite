
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

export default function ManagerPage() {
  const [employees, setEmployees] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [reviewEmployeeCode, setReviewEmployeeCode] = useState("");
  const [aiEmployeeCode, setAiEmployeeCode] = useState("");

  const [quality, setQuality] = useState("4");
  const [attendance, setAttendance] = useState("4");
  const [teamwork, setTeamwork] = useState("4");
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [aiError, setAiError] = useState("");

  // Load employees and reviews.
  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const { data: employeeData, error: employeeError } =
        await supabase
          .from("employees")
          .select("employee_code, full_name")
          .order("full_name", { ascending: true });

      if (employeeError) throw employeeError;

      const { data: reviewData, error: reviewError } =
        await supabase
          .from("reviews")
          .select("*")
          .order("review_month", { ascending: false })
          .order("created_at", { ascending: false });

      if (reviewError) throw reviewError;

      const employeeList = employeeData || [];

      setEmployees(employeeList);
      setReviews(reviewData || []);

      if (employeeList.length > 0) {
        const firstCode = String(employeeList[0].employee_code);

        setReviewEmployeeCode((current) => current || firstCode);
        setAiEmployeeCode((current) => current || firstCode);
      }
    } catch (err) {
      console.error("Loading error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  async function fetchData() {
    await loadData();
  }

  fetchData();
}, []);

  // Submit employee review.
  async function handleSubmitReview(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!reviewEmployeeCode) {
      setError("Please select an employee.");
      return;
    }

    if (!comment.trim()) {
      setError("Please enter manager feedback.");
      return;
    }

    const selectedEmployee = employees.find(
      (employee) =>
        String(employee.employee_code) === String(reviewEmployeeCode)
    );

    if (!selectedEmployee) {
      setError("Selected employee was not found.");
      return;
    }

    setSaving(true);

    try {
      const reviewData = {
        employee_code: String(selectedEmployee.employee_code),
        output_quality: Number(quality),
        attendance: Number(attendance),
        teamwork: Number(teamwork),
        comment: comment.trim(),
        review_month: new Date().toISOString().slice(0, 10),
      };

      const { error: insertError } = await supabase
        .from("reviews")
        .insert([reviewData]);

      if (insertError) throw insertError;

      setMessage(
        `Review successfully saved for ${selectedEmployee.full_name}.`
      );

      setComment("");
      setQuality("4");
      setAttendance("4");
      setTeamwork("4");

      await loadData();

      setAiEmployeeCode(String(selectedEmployee.employee_code));
      setAiAnalysis("");
      setAiError("");
    } catch (err) {
      console.error("Review submission error:", err);
      setError(err.message || "Unable to save review.");
    } finally {
      setSaving(false);
    }
  }

  // Generate Gemini AI performance report.
  async function generateAIAnalysis() {
    setAiError("");
    setAiAnalysis("");

    if (!aiEmployeeCode) {
      setAiError("Please select an employee.");
      return;
    }

    const selectedEmployee = employees.find(
      (employee) =>
        String(employee.employee_code) === String(aiEmployeeCode)
    );

    if (!selectedEmployee) {
      setAiError("Selected employee was not found.");
      return;
    }

    setAiLoading(true);

    try {
      const { data: employeeReviews, error: reviewError } =
        await supabase
          .from("reviews")
          .select("*")
          .eq("employee_code", selectedEmployee.employee_code)
          .order("review_month", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(3);

      if (reviewError) throw reviewError;

      if (!employeeReviews || employeeReviews.length === 0) {
        throw new Error("Please submit a review before generating AI analysis.");
      }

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
        throw new Error(result.error || "Unable to generate AI report.");
      }

      if (
        result.employeeCode &&
        String(result.employeeCode) !== String(selectedEmployee.employee_code)
      ) {
        throw new Error("Employee identity mismatch.");
      }

      if (!result.analysis) {
        throw new Error("AI returned an empty report.");
      }

      setAiAnalysis(result.analysis);
    } catch (err) {
      console.error("AI generation error:", err);
      setAiError(err.message || "AI report generation failed.");
    } finally {
      setAiLoading(false);
    }
  }

  const selectedReviews = reviews.filter(
    (review) =>
      String(review.employee_code) === String(aiEmployeeCode)
  );

  if (loading) {
    return (
      <main style={styles.page}>
        <h2>Loading Manager Dashboard...</h2>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.heading}>Manager Dashboard</h1>
            <p style={styles.subtitle}>
              Employee Performance Management
            </p>
          </div>

          <div style={styles.headerActions}>
            <button
              type="button"
              style={styles.refreshButton}
              onClick={loadData}
            >
              Refresh Data
            </button>

            <Link href="/" style={styles.logoutButton}>
              Logout
            </Link>
          </div>
        </header>

        {error && <p style={styles.error}>{error}</p>}
        {message && <p style={styles.success}>{message}</p>}

        <section style={styles.statsGrid}>
          <div style={styles.statCard}>
            <h2>{employees.length}</h2>
            <p>Total Employees</p>
          </div>

          <div style={styles.statCard}>
            <h2>{reviews.length}</h2>
            <p>Performance Reviews</p>
          </div>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>
            Submit Monthly Performance Review
          </h2>

          <form onSubmit={handleSubmitReview}>
            <label style={styles.label}>Select Employee</label>

            <select
              style={styles.input}
              value={reviewEmployeeCode}
              onChange={(event) =>
                setReviewEmployeeCode(event.target.value)
              }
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

            <label style={styles.label}>Output Quality (1–5)</label>

            <select
              style={styles.input}
              value={quality}
              onChange={(event) => setQuality(event.target.value)}
            >
              {[1, 2, 3, 4, 5].map((number) => (
                <option key={number} value={number}>
                  {number}/5
                </option>
              ))}
            </select>

            <label style={styles.label}>Attendance (1–5)</label>

            <select
              style={styles.input}
              value={attendance}
              onChange={(event) => setAttendance(event.target.value)}
            >
              {[1, 2, 3, 4, 5].map((number) => (
                <option key={number} value={number}>
                  {number}/5
                </option>
              ))}
            </select>

            <label style={styles.label}>Teamwork (1–5)</label>

            <select
              style={styles.input}
              value={teamwork}
              onChange={(event) => setTeamwork(event.target.value)}
            >
              {[1, 2, 3, 4, 5].map((number) => (
                <option key={number} value={number}>
                  {number}/5
                </option>
              ))}
            </select>

            <label style={styles.label}>Manager Feedback</label>

            <textarea
              style={styles.textarea}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Enter employee performance feedback..."
              rows={5}
              required
            />

            <button
              type="submit"
              style={styles.primaryButton}
              disabled={saving || employees.length === 0}
            >
              {saving ? "Saving Review..." : "Submit Review"}
            </button>
          </form>
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>
            AI Performance Analysis
          </h2>

          <p style={styles.subtitle}>
            Generate an AI report using the employees latest three reviews.
          </p>

          <label style={styles.label}>Choose Employee</label>

          <select
            style={styles.input}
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

          <p style={styles.subtitle}>
            Saved reviews: {selectedReviews.length}
          </p>

          <button
            type="button"
            style={styles.primaryButton}
            onClick={generateAIAnalysis}
            disabled={aiLoading || !aiEmployeeCode}
          >
            {aiLoading
              ? "Generating AI Report..."
              : "Generate AI Performance Report"}
          </button>

          {aiError && <p style={styles.error}>{aiError}</p>}

          {aiAnalysis && (
            <div style={styles.report}>
              <h3>AI Performance Report</h3>
              <pre style={styles.reportText}>{aiAnalysis}</pre>
            </div>
          )}
        </section>

        <section style={styles.card}>
          <h2 style={styles.sectionHeading}>
            Recent Performance Reviews
          </h2>

          {reviews.length === 0 ? (
            <p>No performance reviews have been submitted yet.</p>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.cell}>Employee</th>
                    <th style={styles.cell}>Quality</th>
                    <th style={styles.cell}>Attendance</th>
                    <th style={styles.cell}>Teamwork</th>
                    <th style={styles.cell}>Average</th>
                    <th style={styles.cell}>Feedback</th>
                  </tr>
                </thead>

                <tbody>
                  {reviews.map((review) => {
                    const employee = employees.find(
                      (item) =>
                        String(item.employee_code) ===
                        String(review.employee_code)
                    );

                    const average = (
                      (
                        Number(review.output_quality) +
                        Number(review.attendance) +
                        Number(review.teamwork)
                      ) / 3
                    ).toFixed(1);

                    return (
                      <tr key={review.id}>
                        <td style={styles.cell}>
                          {employee
                            ? employee.full_name
                            : review.employee_code}
                          <br />
                          <small>{review.employee_code}</small>
                        </td>

                        <td style={styles.cell}>
                          {review.output_quality}/5
                        </td>

                        <td style={styles.cell}>
                          {review.attendance}/5
                        </td>

                        <td style={styles.cell}>
                          {review.teamwork}/5
                        </td>

                        <td style={styles.cell}>
                          {average}/5
                        </td>

                        <td style={styles.cell}>
                          {review.comment}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f6fb",
    padding: "30px 16px",
    color: "#202938",
    fontFamily: "Arial, sans-serif",
  },

  container: {
    maxWidth: "1100px",
    margin: "0 auto",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "25px",
  },

  headerActions: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
  },

  heading: {
    fontSize: "30px",
    margin: "0 0 8px",
    color: "#173b83",
  },

  subtitle: {
    color: "#667085",
    fontSize: "14px",
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "16px",
    marginBottom: "24px",
  },

  statCard: {
    background: "#fff",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
  },

  card: {
    background: "#fff",
    padding: "24px",
    borderRadius: "12px",
    marginBottom: "24px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
  },

  sectionHeading: {
    fontSize: "21px",
    marginTop: 0,
    marginBottom: "20px",
    color: "#173b83",
  },

  label: {
    display: "block",
    fontWeight: "600",
    marginTop: "16px",
    marginBottom: "7px",
  },

  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #d0d5dd",
    borderRadius: "7px",
    background: "#fff",
    fontSize: "15px",
    boxSizing: "border-box",
  },

  textarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #d0d5dd",
    borderRadius: "7px",
    fontSize: "15px",
    resize: "vertical",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif",
  },

  primaryButton: {
    marginTop: "20px",
    padding: "13px 20px",
    background: "#2457d6",
    color: "#fff",
    border: "none",
    borderRadius: "7px",
    fontWeight: "600",
    cursor: "pointer",
  },

  refreshButton: {
    padding: "11px 17px",
    background: "#fff",
    border: "1px solid #d0d5dd",
    borderRadius: "7px",
    cursor: "pointer",
  },

  logoutButton: {
    padding: "11px 17px",
    background: "#fff",
    border: "1px solid #d0d5dd",
    borderRadius: "7px",
    color: "#b42318",
    textDecoration: "none",
    fontWeight: "600",
  },

  error: {
    padding: "12px",
    background: "#feecec",
    color: "#b42318",
    borderRadius: "7px",
    overflowWrap: "anywhere",
  },

  success: {
    padding: "12px",
    background: "#e8f7ed",
    color: "#18743b",
    borderRadius: "7px",
  },

  report: {
    marginTop: "22px",
    padding: "18px",
    background: "#f8faff",
    border: "1px solid #dce5fa",
    borderRadius: "8px",
  },

  reportText: {
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    fontFamily: "Arial, sans-serif",
    lineHeight: "1.7",
    fontSize: "14px",
  },

  tableWrapper: {
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },

  cell: {
    borderBottom: "1px solid #e5e7eb",
    padding: "12px",
    verticalAlign: "top",
    fontSize: "14px",
  },
};
