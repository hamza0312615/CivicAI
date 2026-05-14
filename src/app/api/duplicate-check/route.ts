import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from '@/lib/supabase';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    const { text, location, department } = await req.json();

    if (!text || !location) {
      return NextResponse.json({ error: 'Text and location are required' }, { status: 400 });
    }

    // Fetch the last 20 complaints from the same general area or department
    const { data: recentComplaints, error } = await supabase
      .from('complaints')
      .select('ticket_id, original_text, location')
      .eq('department', department) // Or we could filter by location string matching, but department is simpler for demo
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      console.error("Supabase error fetching recent complaints:", error);
      return NextResponse.json({ error: 'Failed to fetch recent complaints' }, { status: 500 });
    }

    if (!recentComplaints || recentComplaints.length === 0) {
      return NextResponse.json({ is_duplicate: false, duplicate_ticket_id: null, confidence: 0, reason: "No recent complaints to compare against." });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash", generationConfig: { responseMimeType: "application/json" } });

    const prompt = `You are a duplicate detection AI.
    Compare the "New Complaint" against the list of "Recent Complaints" to determine if the new complaint is describing the EXACT SAME issue as one of the recent complaints.

    Return a JSON object EXACTLY like this:
    {
      "is_duplicate": boolean,
      "duplicate_ticket_id": "string (the ticket_id of the matching complaint, or null if false)",
      "confidence": number (0-100),
      "reason": "string (brief explanation of why it is or isn't a duplicate)"
    }

    New Complaint:
    Text: "${text}"
    Location: "${location}"

    Recent Complaints (JSON array):
    ${JSON.stringify(recentComplaints, null, 2)}
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const jsonStr = responseText.replace(/```json\n|\n```/g, '');
    const parsed = JSON.parse(jsonStr);

    return NextResponse.json(parsed);

  } catch (error: any) {
    console.error("Error checking duplicates:", error);
    return NextResponse.json({ error: 'Failed to check duplicates' }, { status: 500 });
  }
}
