
async function generateAIAnalysis() {
  setAiError("");
  setAiAnalysis("");

  if (!aiEmployeeCode) {
    setAiError("Please select an employee.");
    return;
  }

  const selectedEmployee = employees.find(
    (employee) =>
      String(employee.employee_code).trim() ===
      String(aiEmployeeCode).trim()
  );

  if (!selectedEmployee) {
    setAiError("Employee not found. Please select again.");
    return;
  }

  setAiLoading(true);

  try {
    // Fetch reviews for the selected employee only.
    const { data: employeeReviews, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("employee_code", selectedEmployee.employee_code)
      .order("review_month", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3);

    if (error) {
      throw new Error(error.message);
    }

    if (!employeeReviews || employeeReviews.length === 0) {
      throw new Error(
        `No reviews found for ${selectedEmployee.full_name} (${selectedEmployee.employee_code}). Please submit a review first.`
      );
    }

    // Send selected employee's reviews to the AI API.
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
        result.error || "Unable to generate AI performance report."
      );
    }

    setAiAnalysis(result.analysis);
  } catch (error) {
    console.error("AI Report Error:", error);
    setAiError(error.message || "AI report generation failed.");
  } finally {
    setAiLoading(false);
  }
}
