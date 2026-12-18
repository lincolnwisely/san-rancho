import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

// Server-only: uses the secret key, which bypasses row level security.
export function getSupabase(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) {
      throw new Error("Missing required environment variable: SUPABASE_URL or SUPABASE_SECRET_KEY");
    }
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
