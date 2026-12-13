import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { handleScanRequest, SCAN_KEYS, SCAN_MESSAGES } from "../../../lib/scanHandler";
import { readJsonBody } from "../../../lib/validate";
import { clientIp } from "../../../lib/pseudonym";

export const runtime = "nodejs";

// POST /api/scan  { modelVersion: "DQ-72 v1.1", facts }
// Het oude v0.1-formaat wordt niet meer geaccepteerd. Zie lib/scanHandler.js.
export async function POST(request) {
  const headers = { "Cache-Control": "no-store" };
  const parsed = await readJsonBody(request, SCAN_KEYS);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, reason: "ongeldige_aanvraag", message: SCAN_MESSAGES.ongeldige_aanvraag }, { status: parsed.status, headers });
  }
  const { status, body } = await handleScanRequest(parsed.body, { supabase: getSupabaseAdmin(), ip: clientIp(request.headers) });
  return NextResponse.json(body, { status, headers });
}
