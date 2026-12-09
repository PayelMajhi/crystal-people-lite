
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function EmployeePage() {
  const [employee, setEmployee] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function getEmployeeData() {
      try {
        const employeeCode = localStorage.getItem("employeeCode");

        if (!employeeCode) {
          setError("Please log in again to access your dashboard.");
          setLoading(false);
          return;
        }

        const { data: employeeData, error: employeeError } =
          await supabase
            .from("employees")
            .select("*")
            .eq("employee_code", employeeCode)
            .single();

        if (employeeError || !employeeData) {
          setError("Employee information not found in Supabase.");
          setLoading(false);
          return;
        }

        const { data: reviewData, error: reviewError } =
          await supabase
            .from("reviews")
            .select("*")
            .eq("employee_code", employeeCode)
            .order("review_month", { ascending: false });

        if (reviewError) {
          setError("Unable to load your performance reviews.");
          setLoading(false);
          return;
        }

        setEmployee(employeeData);
        setReviews(reviewData || []);
        setLoading(false);
      } catch (err) {
        setError("Something went wrong while loading your dashboard.");
        setLoading(false);
      }
    }

    getEmployeeData();
  }, []);

  function logout() {
    localStorage.removeItem("userRole");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    localStorage.removeItem("employeeCode");

    window.location = "/";
  }

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce(
            (sum, review) =>
              sum +
              review.output_quality +
              review.attendance +
              review.teamwork,
            0
          ) /
          (reviews.length * 3)
        ).toFixed(1)
      : "0.0";

  if (loading) {
    return <div style={styles.message}>Loading Employee Dashboard...</div>;
  }

  if (error) {
    return (
      <div style={styles.message}>
        <div style={styles.errorBox}>
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>
          <button style={styles.button} onClick={logout}>
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.layout}>
      <aside style={styles.sidebar}>
        <h2 style={styles.logo}>CRYSTAL.</h2>

        <div style={styles.profile}>
          <div style={styles.avatar}>
            {employee.full_name?.charAt(0)}
          </div>
          <h3>{employee.full_name}</h3>
          <p>Employee</p>
        </div>

        <button style={styles.logout} onClick={logout}>
          Logout
        </button>
      </aside>

      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <p style={styles.smallTitle}>EMPLOYEE PORTAL</p>
            <h1>My Dashboard</h1>
            <p style={styles.subtitle}>
              Welcome back, {employee.full_name}
            </p>
          </div>

          <div style={styles.employeeId}>
            Employee ID: <strong>{employee.employee_code}</strong>
          </div>
        </header>

        <section style={styles.banner}>
          <h2>Hello, {employee.full_name}!</h2>
          <p>Here is your monthly performance overview.</p>
        </section>

        <section style={styles.stats}>
          <div style={styles.card}>
            <p>Average Rating</p>
            <h2>{averageRating}/5</h2>
          </div>

          <div style={styles.card}>
            <p>Total Reviews</p>
            <h2>{reviews.length}</h2>
          </div>

          <div style={styles.card}>
            <p>Latest Review</p>
            <h2 style={styles.date}>
              {reviews.length > 0
                ? new Date(
                    reviews[0].review_month + "T00:00:00"
                  ).toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric",
                  })
                : "No reviews"}
            </h2>
          </div>
        </section>

        <section style={styles.history}>
          <h2>My Performance History</h2>
          <p style={styles.subtitle}>
            Your monthly ratings and manager feedback
          </p>

          {reviews.length === 0 ? (
            <div style={styles.empty}>
              No performance reviews available yet.
            </div>
          ) : (
            reviews.map((review) => (
              <div key={review.id} style={styles.review}>
                <div style={styles.reviewHeader}>
                  <h3>
                    {new Date(
                      review.review_month + "T00:00:00"
                    ).toLocaleDateString("en-IN", {
                      month: "long",
                      year: "numeric",
                    })}
                  </h3>

                  <strong>
                    {(
                      (review.output_quality +
                        review.attendance +
                        review.teamwork) /
                      3
                    ).toFixed(1)}
                    /5
                  </strong>
                </div>

                <div style={styles.ratingGrid}>
                  <Rating
                    label="Output Quality"
                    value={review.output_quality}
                  />
                  <Rating
                    label="Attendance"
                    value={review.attendance}
                  />
                  <Rating
                    label="Teamwork"
                    value={review.teamwork}
                  />
                </div>

                <div style={styles.feedback}>
                  <h4>Manager Feedback</h4>
                  <p>
                    {review.comment || "No written feedback provided."}
                  </p>
                </div>
              </div>
            ))
          )}
        </section>

        <footer style={styles.footer}>
          Crystal People Lite | Employee Performance Portal
        </footer>
      </main>
    </div>
  );
}

function Rating({ label, value }) {
  return (
    <div style={styles.ratingBox}>
      <p>{label}</p>
      <strong>{value}/5</strong>
      <div style={styles.track}>
        <div
          style={{
            ...styles.fill,
            width: `${(value / 5) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}

const styles = {
  layout: {
    minHeight: "100vh",
    display: "flex",
    background: "#f3f5f9",
    fontFamily: "Arial, sans-serif",
    color: "#172033",
  },

  sidebar: {
    width: "230px",
    background: "#172033",
    color: "white",
    padding: "30px 20px",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },

  logo: {
    fontSize: "24px",
    margin: "0",
    color: "white",
  },

  profile: {
    textAlign: "center",
    marginTop: "60px",
  },

  avatar: {
    width: "65px",
    height: "65px",
    borderRadius: "50%",
    background: "#2563eb",
    display: "grid",
    placeItems: "center",
    margin: "auto",
    fontSize: "25px",
    fontWeight: "bold",
  },

  logout: {
    marginTop: "auto",
    padding: "13px",
    background: "#263957",
    border: "none",
    borderRadius: "7px",
    color: "white",
    cursor: "pointer",
  },

  main: {
    flex: 1,
    padding: "35px",
    minWidth: 0,
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "25px",
  },

  smallTitle: {
    color: "#2563eb",
    fontSize: "12px",
    fontWeight: "bold",
    letterSpacing: "1px",
  },

  subtitle: {
    color: "#718096",
    fontSize: "14px",
  },

  employeeId: {
    background: "white",
    padding: "15px",
    borderRadius: "8px",
  },

  banner: {
    background: "#2563eb",
    color: "white",
    padding: "30px",
    borderRadius: "12px",
    marginBottom: "25px",
  },

  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "18px",
    marginBottom: "30px",
  },

  card: {
    background: "white",
    padding: "22px",
    borderRadius: "10px",
    border: "1px solid #e5eaf1",
  },

  date: {
    fontSize: "20px",
  },

  history: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
  },

  review: {
    border: "1px solid #e5eaf1",
    padding: "20px",
    borderRadius: "10px",
    marginTop: "20px",
  },

  reviewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  ratingGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "12px",
    marginTop: "20px",
  },

  ratingBox: {
    background: "#f8fafc",
    padding: "14px",
    borderRadius: "8px",
  },

  track: {
    height: "6px",
    background: "#e2e8f0",
    borderRadius: "10px",
    marginTop: "10px",
  },

  fill: {
    height: "6px",
    background: "#2563eb",
    borderRadius: "10px",
  },

  feedback: {
    background: "#f8fafc",
    padding: "15px",
    borderRadius: "8px",
    marginTop: "18px",
  },

  empty: {
    padding: "35px",
    textAlign: "center",
    color: "#718096",
  },

  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "25px",
  },

  message: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#f3f5f9",
    fontFamily: "Arial, sans-serif",
  },

  errorBox: {
    background: "white",
    padding: "30px",
    borderRadius: "12px",
    textAlign: "center",
  },

  button: {
    padding: "12px 20px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
  },
};
