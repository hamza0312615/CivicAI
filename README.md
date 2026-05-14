# CivicAI - Hackathon Ready City Complaint System

CivicAI is an AI-powered city complaint management system built for rapid deployment and hackathons. It uses Next.js 14, Supabase, and Google Gemini API to automatically classify, clean, and deduplicate public complaints, providing an intelligent dashboard for city administrators.

## Features

* **Public Submission Portal:** Users can submit issues (potholes, leaks, etc.).
* **AI Classification (Gemini):** Automatically determines Urgency (CRITICAL/HIGH/MEDIUM/LOW), Department, extracts a summary, tags, and cleans the text of profanity/emotion.
* **AI Deduplication:** Compares new complaints against recent ones in the area. If a match is found, it merges them and increments the report count instead of creating a new ticket.
* **Public Tracker:** Users can check their ticket status and ETA.
* **Admin Dashboard:** Overview statistics, department/urgency charts, and recent activity.
* **Priority Queue:** Algorithmically sorts tickets based on urgency, report count, and age. Automatically flags neglected CRITICAL issues.
* **Admin Detail View:** Compare original vs. AI-cleaned text, update status, reassign departments, and manage activity logs.

## Tech Stack

* **Frontend & API:** Next.js 14 (App Router), Tailwind CSS, Lucide React, Recharts, React Hot Toast
* **Database & Auth:** Supabase (PostgreSQL)
* **AI:** Google Generative AI (Gemini 1.5 Flash)

## Setup Instructions

### 1. Database Setup (Supabase)

1. Create a new Supabase project.
2. Go to the SQL Editor and run the migration script located in `supabase/migrations/20240101000000_init.sql`.

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in your keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_google_gemini_api_key
```

### 3. Install Dependencies & Run

```bash
npm install
npm run dev &
```

### 4. Seed Data (Optional)

To populate the database with 25 sample complaints for demonstration:

```bash
npm install -g ts-node
npx ts-node scripts/seed.ts
```

## Demo Script

1. **Submit messy complaint:** Go to `/submit` and enter a highly emotional, poorly formatted complaint. Watch the AI classify it and clean the text.
2. **Submit duplicate:** Submit another complaint describing the exact same issue in the same location. Watch it merge into the existing ticket.
3. **Admin Queue:** Go to `/admin/queue` to see the priority algorithm in action. Note the pulsing red rows for untouched critical issues.
4. **Analytics:** Check `/admin` to view real-time charts powered by Recharts.
5. **Tracker:** Use the generated ticket ID to check status on `/track`.
