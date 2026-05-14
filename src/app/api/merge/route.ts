import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

// Use the Service Role Key to completely bypass RLS when acting from the trusted backend server
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { ticket_id, new_complaint_text, location } = await req.json();

    if (!ticket_id) {
      return NextResponse.json({ error: 'ticket_id is required' }, { status: 400 });
    }

    // First get the existing complaint
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('complaints')
      .select('id, report_count, merged_ids')
      .eq('ticket_id', ticket_id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 });
    }

    // Create a mock ID for the merged incoming complaint
    const mockNewId = uuidv4();
    const updatedMergedIds = [...(existing.merged_ids || []), mockNewId];

    // Perform the update safely on the server, bypassing RLS
    const { error: updateError } = await supabaseAdmin
      .from('complaints')
      .update({
          report_count: (existing.report_count || 1) + 1,
          merged_ids: updatedMergedIds,
      })
      .eq('id', existing.id);

    if (updateError) {
      throw updateError;
    }

    // Optionally log the merge
    await supabaseAdmin.from('activity_log').insert({
        complaint_id: existing.id,
        action: 'Merged Duplicate',
        note: `Merged a new complaint from location: ${location}`,
    });

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("Error merging complaint:", error);
    return NextResponse.json({ error: 'Failed to merge complaint' }, { status: 500 });
  }
}
