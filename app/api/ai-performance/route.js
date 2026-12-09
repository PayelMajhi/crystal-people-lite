
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const {
      employeeName,
      employeeCode,
      reviews,
    } = await request.json();

    if (!employeeName || !employeeCode || !Array.isArray(reviews)) {
      return NextResponse.json(
        { success: false, error: "Invalid employee or review data." },
        { status: 400 }
      );
    }

    // Ensure every review belongs to the selected employee.
    const selectedReviews = reviews.filter(
      (review) =>
        String(review.employee_code).trim() ===
        String(employeeCode).trim()
    );

    if (selectedReviews.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `No reviews found for ${employeeName} (${employeeCode}).`,
        },
        { status: 404 }
      );
    }

    const latestReviews = [...selectedReviews]
      .sort(
        (a, b) =>
          new Date(b.review_month) - new Date(a.review_month)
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
        return NextResponse.json(
          { success: false, error: "Invalid performance ratings." },
          { status: 400 }
        );
      }
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are a professional HR performance analyst.

Analyse the following employee's performance reviews.

EMPLOYEE NAME: ${employeeName}
EMPLOYEE CODE: ${employeeCode}

REVIEWS:
${JSON.stringify(
  latestReviews.map((review) => ({
    month: review.review_month,
    outputQuality: Number(review.output_quality),
    attendance: Number(review.attendance),
    teamwork: Number(review.teamwork),
    managerFeedback: review.comment || "No feedback provided",
  })),
  null,
  2
)}

Create a professional HR Performance Analysis Report.

Include these sections:

1. Overall Performance
2. Output Quality Analysis
3. Attendance Analysis
4. Teamwork Analysis
5. Strengths
6. Areas for Improvement
7. Three Practical Improvement Suggestions
8. Manager Feedback Summary

Rules:
- Analyse only the supplied employee's reviews.
- Do not mention another employee.
- Ratings are out of 5.
- Do not invent achievements or information.
- Mention the number of reviews analysed.
- If only one review exists, do not claim a performance trend.
- Keep the report clear and professional.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 900,
      },
    });

    const analysis = response.text;

    if (!analysis || !analysis.trim()) {
      throw new Error("Gemini returned an empty report.");
    }

    return NextResponse.json({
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

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Unable to generate AI report.",
      },
      { status: 500 }
    );
  }
}
