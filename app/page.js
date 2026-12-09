
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [role, setRole] = useState("employee");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeLoadError, setEmployeeLoadError] = useState("");
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadEmployees() {
      setLoadingEmployees(true);
      setEmployeeLoadError("");

      const { data, error: fetchError } = await supabase
        .from("employees")
        .select("employee_code, full_name")
        .order("full_name", { ascending: true });

      if (!active) return;

      if (fetchError) {
        console.error("Employee loading error:", fetchError);
        setEmployees([]);
        setEmployeeLoadError(fetchError.message);
      } else {
        setEmployees(data || []);
      }

      setLoadingEmployees(false);
    }

    loadEmployees();

    return () => {
      active = false;
    };
  }, [reloadCount]);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    if (role === "manager") {
      if (
        email.trim().toLowerCase() === "manager@crystalgroup.com" &&
        password === "manager123"
      ) {
        localStorage.setItem("role", "manager");
        localStorage.setItem("userName", "Crystal Manager");
        router.push("/manager");
        return;
      }

      setError("Invalid manager email or password.");
      setLoading(false);
      return;
    }

    if (
      email.trim().toLowerCase() !== "employee@crystalgroup.com" ||
      password !== "employee123"
    ) {
      setError("Invalid employee email or password.");
      setLoading(false);
      return;
    }

    if (loadingEmployees) {
      setError("Please wait while the employee list loads.");
      setLoading(false);
      return;
    }

    if (employeeLoadError) {
      setError("Employee list could not load. Please retry.");
      setLoading(false);
      return;
    }

    if (!employeeCode) {
      setError("Please select your employee name.");
      setLoading(false);
      return;
    }

    const selectedEmployee = employees.find(
      (employee) => employee.employee_code === employeeCode
    );

    if (!selectedEmployee) {
      setError("Please select a valid employee.");
      setLoading(false);
      return;
    }

    localStorage.setItem("role", "employee");
    localStorage.setItem("employeeCode", selectedEmployee.employee_code);
    localStorage.setItem("userName", selectedEmployee.full_name);

    router.push("/employee");
  }

  function changeRole(nextRole) {
    setRole(nextRole);
    setEmail("");
    setPassword("");
    setEmployeeCode("");
    setError("");
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-brand">
          <div className="login-brand-mark">C</div>
          <strong>CRYSTAL PEOPLE</strong>
        </div>

        <div className="login-visual-content">
          <span className="eyebrow">PEOPLE PERFORMANCE PLATFORM</span>

          <h1>
            People.
            <br />
            Performance.
            <br />
            Progress.
          </h1>

          <p>
            A smarter workplace experience that brings employee
            performance, meaningful feedback and continuous growth
            together in one place.
          </p>

          <div className="login-feature-list">
            <div className="login-feature">
              <span>✓</span>
              Monthly performance tracking
            </div>

            <div className="login-feature">
              <span>✓</span>
              Transparent employee feedback
            </div>

            <div className="login-feature">
              <span>✓</span>
              AI-powered performance insights
            </div>
          </div>
        </div>

        <div className="login-visual-footer">
          Crystal People Lite · Employee Performance Management
        </div>
      </section>

      <section className="login-form-area">
        <div className="login-card">
          <h2>Welcome back</h2>

          <p className="login-card-subtitle">
            Sign in to access your performance workspace.
          </p>

          <div className="login-tabs">
            <button
              type="button"
              className={`login-tab ${role === "employee" ? "active" : ""}`}
              onClick={() => changeRole("employee")}
            >
              Employee
            </button>

            <button
              type="button"
              className={`login-tab ${role === "manager" ? "active" : ""}`}
              onClick={() => changeRole("manager")}
            >
              Manager
            </button>
          </div>

          <form onSubmit={handleLogin}>
            {role === "employee" && (
              <>
                <label className="field-label">Employee Name</label>

                <select
                  className="form-control"
                  value={employeeCode}
                  onChange={(event) => {
                    setEmployeeCode(event.target.value);
                    setError("");
                  }}
                  disabled={loadingEmployees || employees.length === 0}
                  required
                >
                  <option value="">
                    {loadingEmployees
                      ? "Loading employees..."
                      : employees.length === 0
                      ? "No employees available"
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

                {loadingEmployees && (
                  <p>Loading employee list from Supabase...</p>
                )}

                {!loadingEmployees && !employeeLoadError && (
                  <p>
                    {employees.length} employees available
                  </p>
                )}

                {employeeLoadError && (
                  <div className="login-error">
                    Unable to load employees: {employeeLoadError}
                    <button
                      type="button"
                      onClick={() => setReloadCount((count) => count + 1)}
                    >
                      Retry loading employees
                    </button>
                  </div>
                )}
              </>
            )}

            <label className="field-label">Email Address</label>

            <input
              className="form-control"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={
                role === "employee"
                  ? "employee@crystalgroup.com"
                  : "manager@crystalgroup.com"
              }
              required
            />

            <label className="field-label">Password</label>

            <input
              className="form-control"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />

            {error && <div className="login-error">{error}</div>}

            <button
              className="primary-button"
              type="submit"
              disabled={
                loading ||
                (role === "employee" && loadingEmployees)
              }
            >
              {loading ? "Signing in..." : "Sign In to Workspace →"}
            </button>
          </form>

          <div className="demo-credentials">
            <strong>Demo Access Credentials</strong>

            {role === "employee" ? (
              <>
                <div>Email: employee@crystalgroup.com</div>
                <div>Password: employee123</div>
              </>
            ) : (
              <>
                <div>Email: manager@crystalgroup.com</div>
                <div>Password: manager123</div>
              </>
            )}
          </div>

          <div className="login-footer">
            © 2026 Crystal People Lite. All rights reserved.
          </div>
        </div>
      </section>
    </main>
  );
}
