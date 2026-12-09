
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [role, setRole] = useState("employee");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");

  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");

  // Load employees from Supabase.
  useEffect(() => {
    async function fetchEmployees() {
      try {
        const { data, error } = await supabase
          .from("employees")
          .select("employee_code, full_name")
          .order("full_name", { ascending: true });

        if (error) throw error;

        setEmployees(data || []);
      } catch (err) {
        console.error("Employee loading error:", err);
        setError(
          "Unable to load employees. Please check your Supabase connection."
        );
      } finally {
        setLoadingEmployees(false);
      }
    }

    fetchEmployees();
  }, []);

  // Handle login.
  function handleLogin(event) {
    event.preventDefault();
    setError("");

    const enteredEmail = email.trim().toLowerCase();
    const enteredPassword = password.trim();

    if (!enteredEmail || !enteredPassword) {
      setError("Please enter your email and password.");
      return;
    }

    setLoggingIn(true);

    // Manager login.
    if (role === "manager") {
      if (
        enteredEmail === "manager@crystalgroup.com" &&
        enteredPassword === "manager123"
      ) {
        localStorage.setItem("role", "manager");
        localStorage.setItem("userRole", "manager");
        localStorage.setItem("userName", "Manager");

        router.push("/manager");
        return;
      }

      setError("Invalid manager email or password.");
      setLoggingIn(false);
      return;
    }

    // Employee login.
    if (
      enteredEmail !== "employee@crystalgroup.com" ||
      enteredPassword !== "employee123"
    ) {
      setError("Invalid employee email or password.");
      setLoggingIn(false);
      return;
    }

    if (!employeeCode) {
      setError("Please select your employee name.");
      setLoggingIn(false);
      return;
    }

    const selectedEmployee = employees.find(
      (employee) =>
        String(employee.employee_code) === String(employeeCode)
    );

    if (!selectedEmployee) {
      setError("Employee not found. Please select again.");
      setLoggingIn(false);
      return;
    }

    // Save employee details.
    localStorage.setItem(
      "employeeCode",
      String(selectedEmployee.employee_code)
    );

    localStorage.setItem(
      "userName",
      selectedEmployee.full_name
    );

    localStorage.setItem("role", "employee");
    localStorage.setItem("userRole", "employee");

    // Open employee dashboard.
    router.push("/employee");
  }

  return (
    <main style={styles.page}>
      <div style={styles.loginCard}>
        <div style={styles.logo}>
          <h1>CRYSTAL PEOPLE</h1>
          <p>Employee Performance Management</p>
        </div>

        <h2 style={styles.title}>Welcome Back</h2>

        <p style={styles.subtitle}>
          Sign in to access your dashboard.
        </p>

        <div style={styles.roleContainer}>
          <button
            type="button"
            style={
              role === "employee"
                ? styles.activeRole
                : styles.roleButton
            }
            onClick={() => {
              setRole("employee");
              setEmail("");
              setPassword("");
              setError("");
            }}
          >
            Employee
          </button>

          <button
            type="button"
            style={
              role === "manager"
                ? styles.activeRole
                : styles.roleButton
            }
            onClick={() => {
              setRole("manager");
              setEmail("");
              setPassword("");
              setError("");
            }}
          >
            Manager
          </button>
        </div>

        <form onSubmit={handleLogin}>
          <label style={styles.label}>Email Address</label>

          <input
            type="email"
            style={styles.input}
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          {role === "employee" && (
            <>
              <label style={styles.label}>Select Your Name</label>

              <select
                style={styles.input}
                value={employeeCode}
                onChange={(event) =>
                  setEmployeeCode(event.target.value)
                }
                required
                disabled={loadingEmployees}
              >
                <option value="">
                  {loadingEmployees
                    ? "Loading employees..."
                    : "Select your name"}
                </option>

                {employees.map((employee) => (
                  <option
                    key={employee.employee_code}
                    value={employee.employee_code}
                  >
                    {employee.full_name} ({employee.employee_code})
                  </option>
                ))}
              </select>

              {!loadingEmployees && employees.length === 0 && (
                <p style={styles.error}>
                  No employees found in Supabase.
                </p>
              )}
            </>
          )}

          <label style={styles.label}>Password</label>

          <input
            type="password"
            style={styles.input}
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            style={styles.loginButton}
            disabled={
              loggingIn ||
              (role === "employee" &&
                (loadingEmployees || employees.length === 0))
            }
          >
            {loggingIn ? "Signing In..." : "Login"}
          </button>
        </form>

        <p style={styles.footer}>
          Crystal Group | People Management Portal
        </p>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f1f5fb",
    padding: "20px",
    fontFamily: "Arial, sans-serif",
  },

  loginCard: {
    width: "100%",
    maxWidth: "430px",
    background: "#ffffff",
    padding: "35px",
    borderRadius: "14px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
    boxSizing: "border-box",
  },

  logo: {
    textAlign: "center",
    marginBottom: "30px",
  },

  title: {
    fontSize: "25px",
    color: "#173b83",
    marginBottom: "8px",
  },

  subtitle: {
    color: "#667085",
    fontSize: "14px",
    marginBottom: "25px",
  },

  roleContainer: {
    display: "flex",
    gap: "10px",
    marginBottom: "25px",
  },

  roleButton: {
    flex: 1,
    padding: "12px",
    border: "1px solid #d0d5dd",
    background: "#ffffff",
    borderRadius: "7px",
    cursor: "pointer",
  },

  activeRole: {
    flex: 1,
    padding: "12px",
    border: "1px solid #2457d6",
    background: "#2457d6",
    color: "#ffffff",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold",
  },

  label: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    marginBottom: "8px",
    marginTop: "17px",
    color: "#344054",
  },

  input: {
    width: "100%",
    padding: "13px",
    border: "1px solid #d0d5dd",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#ffffff",
  },

  loginButton: {
    width: "100%",
    padding: "14px",
    marginTop: "25px",
    background: "#2457d6",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    fontSize: "15px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  error: {
    color: "#b42318",
    background: "#feecec",
    padding: "10px",
    borderRadius: "6px",
    fontSize: "13px",
    overflowWrap: "anywhere",
  },

  footer: {
    textAlign: "center",
    color: "#98a2b3",
    fontSize: "12px",
    marginTop: "25px",
  },
};
