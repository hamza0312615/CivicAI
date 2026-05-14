import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Use createBrowserClient so that it automatically utilizes the cookie-based session established during login
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
