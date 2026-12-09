
import { GoogleGenAI } from "@google/genai";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { success: false, error: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const employeeName = body.employeeName;
    const employeeCode = body.employeeCode;
    const reviews = body.reviews;

    if (!employeeName || !employeeCode || !Array.isArray(reviews)) {
      return Response.json(
        { success: false, error: "Invalid employee or review data." },
        { status: 400 }
      );
    }

    const selectedReviews = reviews.filter(
      (review) =>
        String(review.employee_code).trim() ===
        String(employeeCode).trim()
    );

    if (selectedReviews.length === 0) {
      return Response.json(
        { success: false, error: "No reviews found for this employee." },
        { status: 404 }
      );
    }

    const latestReviews = selectedReviews
      .sort(
        (a, b) =>
          new Date(b.review_month || b.created_at) -
          new Date(a.review_month || a.created_at)
      )
      .slice(0, 3);

    for (const review of latestReviews) {
      const ratings = [
        Number(review.output_quality),
        Number(review.attendance),
        Number(review.teamwork),
      ];

      if (
        ratings.some(
          (rating) =>
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        )
      ) {
        return Response.json(
          { success: false, error: "Invalid performance ratings." },
          { status: 400 }
        );
      }
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are a professional HR performance analyst.

Analyse the following employee reviews.

Employee Name: ${employeeName}
Employee Code: ${employeeCode}

Review Information:
${JSON.stringify(
  latestReviews.map((review) => ({
    month: review.review_month,
    outputQuality: review.output_quality,
    attendance: review.attendance,
    teamwork: review.teamwork,
    managerFeedback: review.comment || "No feedback provided",
  })),
  null,
  2
)}

Generate a professional HR Performance Analysis Report.

Include:
1. Overall Performance
2. Output Quality
3. Attendance
4. Teamwork
5. Strengths
6. Areas for Improvement
7. Three Practical Improvement Suggestions
8. Manager Feedback Summary

Rules:
- Analyse only the selected employee.
- Do not mention other employees.
- Ratings are out of 5.
- Do not invent information.
- Mention how many reviews were analysed.
- Do not claim performance trends from a single review.
- Use clear and professional language.
`;

    const result = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 900,
      },
    });

    const analysis = result.text;

    if (!analysis || !analysis.trim()) {
      throw new Error("Gemini returned an empty report.");
    }

    return Response.json({
      success: true,
      employeeName,
      employeeCode,
      reviewsAnalyzed: latestReviews.length,
      analysis: `
HR PERFORMANCE ANALYSIS REPORT

Employee Name: ${employeeName}
Employee ID: ${employeeCode}
Reviews Analysed: ${latestReviews.length}

${analysis.trim()}
`,
    });

  } catch (error) {
    console.error("AI Performance Error:", error);

    return Response.json(
      {
        success: false,
        error: error.message || "AI report generation failed.",
      },
      { status: 500 }
    );
  }
}
