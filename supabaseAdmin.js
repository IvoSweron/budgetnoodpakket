import { createClient } from "@supabase/supabase-js";

// Alleen op de server gebruiken. De service role key mag nooit in de browser komen.
export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null; // nog niet ingesteld: site werkt, maar slaat niets op
  return createClient(url, key, { auth: { persistSession: false } });
}
