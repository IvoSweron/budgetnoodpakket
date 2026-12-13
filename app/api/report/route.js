import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { handleReportRequest, ALLOWED_KEYS, MESSAGES } from "../../../lib/report/send";
import { readJsonBody } from "../../../lib/validate";
import { clientIp } from "../../../lib/pseudonym";

export const runtime = "nodejs";

// POST /api/report  { modelVersion, token, facts, email }
// Verstuurt de gratis uitslag als pdf per e-mail. Zie lib/report/send.js.
export async function POST(request) {
  const headers = { "Cache-Control": "no-store" };
  const parsed = await readJsonBody(request, ALLOWED_KEYS);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, reason: "ongeldige_aanvraag", message: MESSAGES.ongeldige_aanvraag }, { status: parsed.status, headers });
  }
  const { status, body } = await handleReportRequest(parsed.body, { supabase: getSupabaseAdmin(), ip: clientIp(request.headers) });
  return NextResponse.json(body, { status, headers });
}
