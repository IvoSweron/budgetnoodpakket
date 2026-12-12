import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { handleReportRequest } from "../../../lib/report/send";

export const runtime = "nodejs";

// POST /api/report  { token, facts, email }
// Verstuurt de gratis uitslag als pdf per e-mail. Zie lib/report/send.js.
export async function POST(request) {
  const body = await request.json().catch(() => null);
  const { status, body: out } = await handleReportRequest(body, { supabase: getSupabaseAdmin() });
  return NextResponse.json(out, { status, headers: { "Cache-Control": "no-store" } });
}
