import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { computeResult } from "../../../lib/dq72";
import { buildScanRecord } from "../../../lib/scanStore";

// Twee formaten tijdens de overgang:
// - Nieuw (DQ-72): { facts }. De server berekent zelf de uitslag, zodat die
//   altijd met de juiste modelversie en dezelfde code tot stand komt.
// - Oud (v0.1): { profile, answers, result }. Werkt ongewijzigd door tot de
//   nieuwe scan (stap 3) live staat.
export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (body?.facts) return handleDq72(body.facts);
  if (body?.result) return handleLegacy(body);
  return NextResponse.json({ error: "Ongeldige invoer" }, { status: 400 });
}

async function handleDq72(facts) {
  let result;
  try {
    result = computeResult(facts);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Ongeldige invoer" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ result, token: null, stored: false });

  const record = buildScanRecord(facts, result);
  const { data, error } = await supabase.from("scans").insert(record).select("id").single();
  if (error) {
    console.error(error);
    return NextResponse.json({ result, token: null, id: null, stored: false });
  }
  return NextResponse.json({ result, token: record.result_token, id: data.id, stored: true });
}

async function handleLegacy(body) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ id: null, stored: false });

  const { profile, answers, result } = body;
  const { data, error } = await supabase
    .from("scans")
    .insert({
      profile,
      answers,
      total_score: result.total,
      hours: result.hours,
      risk_level: result.risk?.key,
      weakest_category: result.weakest,
      category_scores: result.categoryScores,
    })
    .select("id")
    .single();

  if (error) {
    console.error(error);
    return NextResponse.json({ id: null, stored: false });
  }
  return NextResponse.json({ id: data.id, stored: true });
}
