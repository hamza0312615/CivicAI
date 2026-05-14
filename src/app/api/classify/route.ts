import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", generationConfig: { responseMimeType: "application/json" } });

    const prompt = `You are a city complaint classification AI.
    Analyze the following complaint text and return a JSON object with the following structure exactly:
    {
      "cleaned_text": "Professional and polite version of the complaint, keeping all facts but removing profanity or extreme emotion.",
      "urgency": "One of: CRITICAL, HIGH, MEDIUM, LOW",
      "department": "One of: Roads, Water, Electricity, Sanitation, Traffic, Safety, Noise, Emergency, Other",
      "summary": "A 1-2 sentence summary of the issue",
      "tags": ["array", "of", "relevant", "tags"],
      "action_suggestion": "A suggested action for the department to take",
      "urgency_reason": "Brief reason for the assigned urgency level"
    }

    Complaint text:
    "${text}"
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Attempt to parse JSON. Gemini should return valid JSON due to responseMimeType
    const jsonStr = responseText.replace(/```json\n|\n```/g, ''); // just in case
    const parsed = JSON.parse(jsonStr);

    return NextResponse.json(parsed);

  } catch (error: any) {
    console.error("Error classifying complaint:", error);
    return NextResponse.json({ error: 'Failed to classify complaint' }, { status: 500 });
  }
}
