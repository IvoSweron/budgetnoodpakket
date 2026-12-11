import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body?.result) {
    return NextResponse.json({ error: "Ongeldige invoer" }, { status: 400 });
  }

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
