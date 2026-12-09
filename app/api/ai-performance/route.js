
import { GoogleGenAI } from "@google/genai";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const {
      employeeName,
      employeeCode,
      reviews,
    } = await request.json();

    if (
      !employeeName ||
      !employeeCode ||
      !Array.isArray(reviews)
    ) {
      return Response.json(
        { error: "Invalid employee or review information." },
        { status: 400 }
      );
    }

    // Keep only reviews belonging to the requested employee.
    const verifiedReviews = reviews.filter(
      (review) =>
        String(review.employee_code).trim() ===
        String(employeeCode).trim()
    );

    if (verifiedReviews.length === 0) {
      return Response.json(
        {
          error: "No matching reviews found for the selected employee.",
        },
        { status: 400 }
      );
    }

    // Sort newest first and analyse up to three reviews.
    const latestReviews = [...verifiedReviews]
      .sort((a, b) => {
        const dateDifference =
          new Date(b.review_month) - new Date(a.review_month);

        if (dateDifference !== 0) {
          return dateDifference;
        }

        return (
          new Date(b.created_at || 0) -
          new Date(a.created_at || 0)
        );
      })
      .slice(0, 3)
      .map((review) => ({
        employeeCode: String(review.employee_code),
        reviewMonth: review.review_month,
        outputQuality: Number(review.output_quality),
        attendance: Number(review.attendance),
        teamwork: Number(review.teamwork),
        managerFeedback:
          review.comment || "No manager feedback provided.",
      }));

    // Validate ratings before sending data to Gemini.
    for (const review of latestReviews) {
      const ratings = [
        review.outputQuality,
        review.attendance,
        review.teamwork,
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
          { error: "Invalid performance ratings found." },
          { status: 400 }
        );
      }
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are a professional HR performance analyst.

Prepare a performance analysis using ONLY the supplied
employee review records.

EMPLOYEE ID: ${employeeCode}
EMPLOYEE NAME: ${employeeName}

IMPORTANT IDENTITY RULES:
- Analyse only employee ID ${employeeCode}.
- The employee name is exactly ${employeeName}.
- Never substitute another employee's name or ID.
- Do not invent ratings, feedback, achievements or facts.
- Do not combine information from different employees.

NUMBER OF REVIEWS ANALYSED: ${latestReviews.length}

REVIEW DATA:
${JSON.stringify(latestReviews, null, 2)}

Write a clear, professional HR report with these sections:

1. Overall Performance
2. Output Quality
3. Attendance
4. Teamwork
5. Improvement Areas
6. Three Improvement Suggestions
7. Manager Feedback

ANALYSIS REQUIREMENTS:
- Ratings range from 1 to 5.
- Explain the ratings using the supplied review data.
- Compare performance across reviews when multiple reviews exist.
- Mention positive patterns and areas needing improvement.
- Give exactly three practical improvement suggestions.
- If only one review exists, clearly state that the analysis is based on one review.
- Do not claim a trend when there is insufficient historical data.
- Keep the report concise, professional and easy to understand.
- Do not mention any other employee.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 700,
      },
    });

    const analysis = response.text;

    if (!analysis || !analysis.trim()) {
      return Response.json(
        { error: "Gemini returned an empty report." },
        { status: 502 }
      );
    }

    // Add employee identity from verified application data,
    // rather than relying on Gemini to generate it correctly.
    const finalReport = `
HR PERFORMANCE ANALYSIS REPORT

Employee Name: ${employeeName}
Employee ID: ${employeeCode}
Reviews Analysed: ${latestReviews.length}

${analysis.trim()}
`;

    return Response.json({
      success: true,
      employeeName,
      employeeCode,
      reviewsAnalyzed: latestReviews.length,
      analysis: finalReport,
    });

  } catch (error) {
    console.error("AI Performance Error:", error);

    return Response.json(
      {
        error:
          error.message ||
          "Unable to generate AI performance analysis.",
      },
      { status: 500 }
    );
  }
}
