import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";
import { TOKEN_RE, publicResult } from "../../../../lib/scanStore";

// Uitslag ophalen via de privélink. Alleen met de volledige, willekeurige code;
// er is geen lijst en geen zoekfunctie. Antwoordt bij een onbekende of
// ongeldige code steeds hetzelfde, zodat codes niet te raden zijn.
export async function GET(request, { params }) {
  const { token } = await params;
  const notFound = NextResponse.json({ error: "Niet gevonden" }, { status: 404 });
  if (!TOKEN_RE.test(token || "")) return notFound;

  const supabase = getSupabaseAdmin();
  if (!supabase) return notFound;

  const { data, error } = await supabase
    .from("scans")
    .select("model_version, assessed_at, score_confirmed, score_possible, completeness, provisional, label, category_scores, critical_flags, uncertainties, audit")
    .eq("result_token", token)
    .maybeSingle();

  if (error) console.error("Uitslag ophalen mislukt:", error.code);
  if (error || !data) return notFound;

  return NextResponse.json(publicResult(data), {
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
