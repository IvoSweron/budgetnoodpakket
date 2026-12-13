import { notFound } from "next/navigation";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { TOKEN_RE, publicResult } from "../../../lib/scanStore";
import ResultView from "../../../components/ResultView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Jouw 72-uurs voorbereidingsscore – Budget Noodpakket",
  robots: { index: false, follow: false },
};

async function load(token) {
  if (!TOKEN_RE.test(token || "")) return null;
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("scans")
    .select("model_version, assessed_at, score_confirmed, score_possible, completeness, provisional, label, category_scores, critical_flags, uncertainties, audit")
    .eq("result_token", token)
    .maybeSingle();
  if (error) console.error("Uitslag ophalen mislukt:", error.code);
  return data ? publicResult(data) : null;
}

export default async function SavedResultPage({ params }) {
  const { token } = await params;
  const saved = await load(token);
  if (!saved) notFound();

  return (
    <>
      <h1 style={{ fontSize: "1.5rem" }}>Jouw bewaarde uitslag</h1>
      <ResultView result={saved} saved assessedAt={saved.assessedAt} />
      <p><a href="/scan" className="btn btn-secondary btn-block">Doe de scan opnieuw</a></p>
    </>
  );
}
