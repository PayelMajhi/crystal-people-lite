
async function generateAIAnalysis() {
  setAiError("");
  setAiAnalysis("");

  if (!aiEmployeeCode) {
    setAiError("Please select an employee for AI analysis.");
    return;
  }

  const selectedEmployee = employees.find(
    (employee) =>
      String(employee.employee_code).trim() ===
      String(aiEmployeeCode).trim()
  );

  if (!selectedEmployee) {
    setAiError("Selected employee was not found.");
    return;
  }

  setAiLoading(true);

  try {
    // Fetch reviews directly from Supabase for this employee only.
    const { data: employeeReviews, error: reviewError } =
      await supabase
        .from("reviews")
        .select("*")
        .eq("employee_code", selectedEmployee.employee_code)
        .order("review_month", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(3);

    if (reviewError) {
      throw new Error(reviewError.message);
    }

    if (!employeeReviews || employeeReviews.length === 0) {
      throw new Error(
        `No performance reviews found for ${selectedEmployee.full_name}.`
      );
    }

    // Verify that every review belongs to the selected employee.
    const verifiedReviews = employeeReviews.filter(
      (review) =>
        String(review.employee_code).trim() ===
        String(selectedEmployee.employee_code).trim()
    );

    if (verifiedReviews.length === 0) {
      throw new Error("No matching employee reviews were found.");
    }

    const response = await fetch("/api/ai-performance", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        employeeName: selectedEmployee.full_name,
        employeeCode: selectedEmployee.employee_code,
        reviews: verifiedReviews,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Unable to generate AI performance report."
      );
    }

    // Verify the returned employee identity.
    if (
      String(result.employeeCode).trim() !==
      String(selectedEmployee.employee_code).trim()
    ) {
      throw new Error(
        "Employee identity mismatch. Please generate the report again."
      );
    }

    setAiAnalysis(result.analysis);
  } catch (error) {
    console.error("AI Performance Analysis Error:", error);
    setAiError(
      error.message || "Unable to generate AI performance report."
    );
  } finally {
    setAiLoading(false);
  }
}
