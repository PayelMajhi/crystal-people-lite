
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
        console.error(err);
        setError("Unable to load employees. Check Supabase connection.");
      } finally {
        setLoadingEmployees(false);
      }
    }

    fetchEmployees();
  }, []);

  function handleLogin(event) {
    event.preventDefault();
    setError("");

    const enteredEmail = email.trim().toLowerCase();
    const enteredPassword = password.trim();

    setLoggingIn(true);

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

    localStorage.setItem(
      "employeeCode",
      String(selectedEmployee.employee_code)
    );
    localStorage.setItem("userName", selectedEmployee.full_name);
    localStorage.setItem("role", "employee");
    localStorage.setItem("userRole", "employee");

    router.push("/employee");
  }

  function selectRole(selectedRole) {
    setRole(selectedRole);
    setEmail("");
    setPassword("");
    setError("");
  }

  return (
    <main style={styles.page}>
      <div style={styles.container}>

        <section style={styles.loginCard}>
          <div style={styles.logoIcon}>CP</div>

          <h1 style={styles.brand}>CRYSTAL PEOPLE</h1>
          <p style={styles.brandSubtitle}>
            Employee Performance Management System
          </p>

          <div style={styles.heading}>
            <h2>Welcome Back</h2>
            <p>Sign in to continue to your dashboard.</p>
          </div>

          <div style={styles.roleContainer}>
            <button
              type="button"
              style={role === "employee" ? styles.activeRole : styles.roleButton}
              onClick={() => selectRole("employee")}
            >
              Employee
            </button>

            <button
              type="button"
              style={role === "manager" ? styles.activeRole : styles.roleButton}
              onClick={() => selectRole("manager")}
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
                <label style={styles.label}>Select Employee</label>
                <select
                  style={styles.input}
                  value={employeeCode}
                  onChange={(event) => setEmployeeCode(event.target.value)}
                  disabled={loadingEmployees}
                  required
                >
                  <option value="">
                    {loadingEmployees ? "Loading employees..." : "Choose your name"}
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
              {loggingIn ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p style={styles.footer}>
            © 2026 Crystal Group. All rights reserved.
          </p>
        </section>

        <aside style={styles.demoCard}>
          <div style={styles.demoTag}>ASSESSMENT DEMO ACCESS</div>

          <h2 style={styles.demoHeading}>Demo Credentials</h2>
          <p style={styles.demoDescription}>
            Use the following credentials to explore the application.
          </p>

          <div style={styles.credentialBox}>
            <div style={styles.credentialTitle}>MANAGER ACCESS</div>
            <p style={styles.credentialLabel}>Email</p>
            <p style={styles.credentialValue}>manager@crystalgroup.com</p>
            <p style={styles.credentialLabel}>Password</p>
            <p style={styles.credentialValue}>manager123</p>
          </div>

          <div style={styles.credentialBox}>
            <div style={styles.credentialTitle}>EMPLOYEE ACCESS</div>
            <p style={styles.credentialLabel}>Email</p>
            <p style={styles.credentialValue}>employee@crystalgroup.com</p>
            <p style={styles.credentialLabel}>Password</p>
            <p style={styles.credentialValue}>employee123</p>
            <p style={styles.demoHint}>
              Select an employee name from the login dropdown.
            </p>
          </div>

          <div style={styles.demoNote}>
            <strong>Explore the portal</strong>
            <p>
              Managers can submit monthly performance reviews and generate
              AI-powered insights. Employees can view their performance
              history and manager feedback.
            </p>
          </div>
        </aside>

      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "35px 20px",
    background: "linear-gradient(135deg, #eef3ff, #f8faff)",
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box",
  },

  container: {
    width: "100%",
    maxWidth: "1000px",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
    gap: "25px",
    alignItems: "stretch",
  },

  loginCard: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "35px",
    boxShadow: "0 12px 40px rgba(20, 45, 90, 0.08)",
    boxSizing: "border-box",
  },

  logoIcon: {
    width: "48px",
    height: "48px",
    borderRadius: "12px",
    background: "#2457d6",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    fontWeight: "bold",
    marginBottom: "14px",
  },

  brand: {
    color: "#173b83",
    fontSize: "23px",
    letterSpacing: "1.5px",
    margin: "0 0 6px",
  },

  brandSubtitle: {
    color: "#667085",
    fontSize: "13px",
    margin: 0,
  },

  heading: {
    marginTop: "38px",
    marginBottom: "23px",
  },

  headingTitle: {
    color: "#173b83",
  },

  roleContainer: {
    display: "flex",
    gap: "10px",
    marginBottom: "23px",
  },

  roleButton: {
    flex: 1,
    padding: "12px",
    background: "#ffffff",
    border: "1px solid #d0d5dd",
    borderRadius: "8px",
    color: "#344054",
    cursor: "pointer",
    fontWeight: "600",
  },

  activeRole: {
    flex: 1,
    padding: "12px",
    background: "#2457d6",
    border: "1px solid #2457d6",
    borderRadius: "8px",
    color: "#ffffff",
    cursor: "pointer",
    fontWeight: "600",
  },

  label: {
    display: "block",
    color: "#344054",
    fontSize: "13px",
    fontWeight: "600",
    marginBottom: "8px",
    marginTop: "17px",
  },

  input: {
    width: "100%",
    padding: "13px",
    border: "1px solid #d0d5dd",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#ffffff",
    color: "#344054",
  },

  loginButton: {
    width: "100%",
    marginTop: "25px",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#2457d6",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: "bold",
    cursor: "pointer",
  },

  error: {
    color: "#b42318",
    background: "#feecec",
    padding: "10px",
    borderRadius: "7px",
    fontSize: "13px",
  },

  footer: {
    textAlign: "center",
    color: "#98a2b3",
    fontSize: "11px",
    marginTop: "28px",
  },

  demoCard: {
    background: "#173b83",
    color: "#ffffff",
    borderRadius: "16px",
    padding: "35px",
    boxShadow: "0 12px 40px rgba(20, 45, 90, 0.12)",
    boxSizing: "border-box",
  },

  demoTag: {
    display: "inline-block",
    padding: "7px 11px",
    borderRadius: "20px",
    background: "rgba(255,255,255,0.14)",
    color: "#dce8ff",
    fontSize: "10px",
    fontWeight: "bold",
    letterSpacing: "1px",
  },

  demoHeading: {
    fontSize: "26px",
    marginTop: "25px",
    marginBottom: "10px",
  },

  demoDescription: {
    color: "#d5e1ff",
    fontSize: "13px",
    lineHeight: 1.7,
    marginBottom: "25px",
  },

  credentialBox: {
    background: "rgba(255,255,255,0.10)",
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: "11px",
    padding: "18px",
    marginBottom: "17px",
    overflowWrap: "anywhere",
  },

  credentialTitle: {
    color: "#bcd1ff",
    fontSize: "11px",
    fontWeight: "bold",
    letterSpacing: "1px",
    marginBottom: "14px",
  },

  credentialLabel: {
    color: "#c7d7f7",
    fontSize: "11px",
    margin: "10px 0 4px",
  },

  credentialValue: {
    color: "#ffffff",
    fontSize: "14px",
    fontWeight: "600",
    margin: 0,
  },

  demoHint: {
    color: "#d5e1ff",
    fontSize: "11px",
    lineHeight: 1.6,
    marginBottom: 0,
  },

  demoNote: {
    marginTop: "24px",
    paddingTop: "20px",
    borderTop: "1px solid rgba(255,255,255,0.2)",
    fontSize: "13px",
    lineHeight: 1.7,
    color: "#e0eaff",
  },
};
