import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();

  if (!EMAIL_RE.test(email) || body?.consent !== true) {
    return NextResponse.json({ error: "Ongeldig e-mailadres of geen toestemming" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ ok: true, stored: false });

  const { error } = await supabase.from("leads").insert({
    email,
    scan_id: body.scanId || null,
    hours: Number.isFinite(body.hours) ? body.hours : null,
    consent: true,
    consent_text:
      "Ik wil mijn uitslag en praktische tips van Budget Noodpakket ontvangen. Afmelden kan altijd.",
  });

if (error) {
  console.error(error);
  return NextResponse.json(
    {
      error: error.message,
      details: error
    },
    { status: 500 }
  );
}
  return NextResponse.json({ ok: true, stored: true });
}
