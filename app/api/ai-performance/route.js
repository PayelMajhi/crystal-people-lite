
import { GoogleGenAI } from "@google/genai";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API key is missing. Check .env.local." },
        { status: 500 }
      );
    }

    const { employeeName, employeeCode, reviews } =
      await request.json();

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

    if (reviews.length === 0) {
      return Response.json(
        { error: "No performance reviews available." },
        { status: 400 }
      );
    }

    // Sort reviews from newest to oldest
    const sortedReviews = [...reviews].sort(
      (a, b) =>
        new Date(b.review_month) - new Date(a.review_month)
    );

    // Analyse only the latest two reviews
    const latestReviews = sortedReviews.slice(0, 2).map((review) => ({
      month: review.review_month,
      outputQuality: review.output_quality,
      attendance: review.attendance,
      teamwork: review.teamwork,
      feedback: review.comment || "No feedback provided",
    }));

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
You are a professional HR performance analyst.

Analyse the following employee performance data.

Employee Name: ${employeeName}
Employee ID: ${employeeCode}

Performance Reviews:
${JSON.stringify(latestReviews)}

Prepare a concise professional report using these seven headings:

1. Overall Performance
2. Output Quality
3. Attendance
4. Teamwork
5. Improvement Areas
6. Three Improvement Suggestions
7. Manager Feedback

Instructions:
- Ratings range from 1 to 5.
- Use only the supplied ratings and comments.
- Do not invent information.
- Mention that the analysis uses ${latestReviews.length} review(s).
- Give exactly three practical improvement suggestions.
- Keep the report under 130 words.
- Complete all seven sections.
- Use clear, professional language.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 350,
      },
    });

    const analysis = response.text;

    if (!analysis || !analysis.trim()) {
      return Response.json(
        { error: "Gemini returned an empty report. Please try again." },
        { status: 502 }
      );
    }

    return Response.json({
      success: true,
      employeeName,
      employeeCode,
      reviewsAnalyzed: latestReviews.length,
      analysis: analysis.trim(),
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
