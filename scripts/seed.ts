import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const sampleComplaints = [
  {
    original_text: "There is a massive pothole on Main St that just ruined my tire!",
    cleaned_text: "Large pothole reported on Main St causing vehicle damage.",
    urgency: "HIGH",
    department: "Roads",
    status: "new",
    summary: "Large pothole on Main St",
    tags: ["pothole", "road damage", "safety hazard"],
    action_suggestion: "Dispatch road repair crew to fill pothole.",
    location: "Main St",
    report_count: 3
  },
  {
    original_text: "Water has been leaking from a pipe on 5th Ave for two days now.",
    cleaned_text: "Continuous water leak observed from a pipe on 5th Ave for 48 hours.",
    urgency: "MEDIUM",
    department: "Water",
    status: "in_progress",
    summary: "Water leak on 5th Ave",
    tags: ["water leak", "pipe"],
    action_suggestion: "Send water technician to inspect and repair leak.",
    location: "5th Ave",
    report_count: 1
  },
  {
    original_text: "The streetlight at the corner of Elm and Oak is out. It's pitch black and dangerous.",
    cleaned_text: "Streetlight outage reported at Elm and Oak intersection, creating a visibility hazard.",
    urgency: "HIGH",
    department: "Electricity",
    status: "new",
    summary: "Streetlight out at Elm/Oak",
    tags: ["streetlight", "outage", "safety"],
    action_suggestion: "Replace bulb or repair electrical connection at Elm/Oak streetlight.",
    location: "Elm and Oak",
    report_count: 5
  },
  {
    original_text: "Trash hasn't been picked up on Maple Drive all week. It smells awful.",
    cleaned_text: "Missed sanitation collection on Maple Drive for the current week, causing odor issues.",
    urgency: "LOW",
    department: "Sanitation",
    status: "resolved",
    summary: "Missed trash pickup on Maple Dr",
    tags: ["trash", "missed pickup", "odor"],
    action_suggestion: "Schedule make-up collection for Maple Drive.",
    location: "Maple Drive",
    report_count: 1
  },
  {
    original_text: "Traffic lights at Broadway and 7th are completely out!",
    cleaned_text: "Total failure of traffic signals at Broadway and 7th intersection.",
    urgency: "CRITICAL",
    department: "Traffic",
    status: "escalated",
    summary: "Traffic lights out at Broadway/7th",
    tags: ["traffic light", "outage", "critical hazard"],
    action_suggestion: "Immediate dispatch of traffic control and repair technicians.",
    location: "Broadway and 7th",
    report_count: 12
  },
  // Adding more to reach 25
];

// Duplicate sample data to reach 25 items with slight variations
for (let i = 0; i < 20; i++) {
  const base = sampleComplaints[i % 5];
  sampleComplaints.push({
    ...base,
    original_text: `${base.original_text} (Report ${i + 6})`,
    location: `${base.location} Area`,
    status: ['new', 'in_progress', 'resolved', 'escalated'][Math.floor(Math.random() * 4)] as any,
    report_count: Math.floor(Math.random() * 5) + 1,
    urgency: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'][Math.floor(Math.random() * 4)] as any,
  });
}


async function seed() {
  console.log("Seeding complaints...");
  for (const c of sampleComplaints) {
    const ticket_id = `TCK-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from('complaints').insert({
        ...c,
        ticket_id,
        // For testing priority sorting, vary the creation times
        created_at: new Date(Date.now() - Math.random() * 1000000000).toISOString()
    });

    if (error) {
        console.error("Error inserting:", error);
    } else {
        console.log(`Inserted ticket ${ticket_id}`);
    }
  }
  console.log("Seeding complete.");
}

seed();
