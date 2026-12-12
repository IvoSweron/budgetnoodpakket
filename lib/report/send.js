// Verstuurt de gratis uitslag als pdf per e-mail via Resend.
//
// Veiligheid en privacy:
// - Alleen voor een bestaande scan (geheime resultaatcode), binnen 24 uur.
// - De server rekent de uitslag opnieuw uit en controleert die tegen de
//   opgeslagen score: scherm en pdf zijn dus gelijk.
// - Hetzelfde adres krijgt per scan maar één e-mail; maximaal 3 adressen per scan.
// - Het e-mailadres wordt niet opgeslagen, alleen een hash om dubbel versturen
//   te voorkomen. Geen marketing.

import { createHash } from "node:crypto";
import { computeResult } from "../dq72";
import { buildReport } from "../dq72/report";
import { TOKEN_RE } from "../scanStore";
import { renderReportPdf } from "./pdf";

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const MAX_PER_SCAN = 3;
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const MESSAGES = {
  ongeldig_email: "Vul een geldig e-mailadres in.",
  ongeldige_aanvraag: "Er ging iets mis met je uitslag. Doe de scan opnieuw.",
  scan_niet_gevonden: "Je uitslag is niet gevonden. Doe de scan opnieuw.",
  verlopen: "Je kunt de pdf tot 24 uur na de scan aanvragen. Doe de scan opnieuw.",
  al_verstuurd: "De pdf is al naar dit e-mailadres verstuurd. Kijk ook in je map met ongewenste e-mail.",
  te_vaak: "De pdf van deze uitslag is al naar het maximale aantal adressen verstuurd.",
  niet_ingesteld: "Versturen per e-mail is nog niet beschikbaar. Probeer het later opnieuw.",
  verzendfout: "Het versturen is niet gelukt. Probeer het over een paar minuten opnieuw.",
};

const fail = (status, reason) => ({ status, body: { ok: false, reason, message: MESSAGES[reason] } });

export const emailHash = (scanId, email) => createHash("sha256").update(`${scanId}:${email}`).digest("hex");

export function emailHtml(report) {
  return `<!doctype html><html lang="nl"><body style="font-family:Arial,sans-serif;color:#1d2a33;line-height:1.5">
<p>Hallo,</p>
<p>In de bijlage vind je je gratis uitslag van de 72-uurs voorbereidingsscan van Budget Noodpakket.
Je voorbereidingsscore is <strong>${report.score} van 100</strong>.</p>
<p>Je hebt deze e-mail zelf aangevraagd op budgetnoodpakket.nl. We gebruiken je e-mailadres alleen om dit rapport te versturen en sturen je geen nieuwsbrieven.</p>
<p>Wil je weten hoe de score is berekend? Lees <a href="https://budgetnoodpakket.nl/methode">budgetnoodpakket.nl/methode</a>.</p>
<p>Bij acute nood: bel 112.</p>
<p>Met vriendelijke groet,<br>Budget Noodpakket</p>
</body></html>`;
}

export async function sendViaResend({ apiKey, from, to, subject, html, pdf, idempotencyKey, fetchImpl = fetch }) {
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({
      from, to: [to], subject, html,
      attachments: [{ filename: "uitslag-budgetnoodpakket.pdf", content: Buffer.from(pdf).toString("base64") }],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) throw new Error(`Resend ${res.status}: ${data.name || ""} ${data.message || ""}`.trim());
  return data.id;
}

export async function handleReportRequest(body, { supabase, env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  // Honeypot: echte bezoekers laten dit veld leeg.
  if (body?.website) return { status: 200, body: { ok: true } };

  const email = String(body?.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(400, "ongeldig_email");
  if (!TOKEN_RE.test(String(body?.token || "")) || !body?.facts || typeof body.facts !== "object") return fail(400, "ongeldige_aanvraag");
  if (!env.RESEND_API_KEY || !supabase) return fail(503, "niet_ingesteld");

  const { data: scan, error } = await supabase
    .from("scans")
    .select("id, score_confirmed, model_version, assessed_at")
    .eq("result_token", body.token)
    .maybeSingle();
  if (error || !scan) return fail(404, "scan_niet_gevonden");
  if (scan.assessed_at && now - new Date(scan.assessed_at).getTime() > MAX_AGE_MS) return fail(410, "verlopen");

  let result;
  try { result = computeResult(body.facts); } catch { return fail(400, "ongeldige_aanvraag"); }
  if (result.scoreConfirmed !== scan.score_confirmed || (scan.model_version && result.modelVersion !== scan.model_version)) {
    return fail(400, "ongeldige_aanvraag");
  }

  const { count } = await supabase.from("report_sends").select("id", { count: "exact", head: true }).eq("scan_id", scan.id);
  if ((count ?? 0) >= MAX_PER_SCAN) return fail(429, "te_vaak");

  // Eerst claimen, dan versturen: zo kan dezelfde aanvraag nooit twee keer weg.
  const hash = emailHash(scan.id, email);
  const { data: claim, error: claimError } = await supabase
    .from("report_sends").insert({ scan_id: scan.id, email_hash: hash }).select("id").single();
  if (claimError) {
    if (claimError.code === "23505") return fail(409, "al_verstuurd");
    console.error("Rapport: registreren mislukt:", claimError.code, claimError.message);
    return fail(502, "verzendfout");
  }

  try {
    const report = buildReport(result, { assessedAt: scan.assessed_at });
    const pdf = await renderReportPdf(report);
    const providerId = await sendViaResend({
      apiKey: env.RESEND_API_KEY,
      from: env.REPORT_FROM_EMAIL || "Budget Noodpakket <uitslag@budgetnoodpakket.nl>",
      to: email,
      subject: `Jouw voorbereidingsscore: ${report.score} van 100`,
      html: emailHtml(report),
      pdf,
      idempotencyKey: `uitslag-${hash}`,
      fetchImpl,
    });
    await supabase.from("report_sends").update({ provider_id: providerId }).eq("id", claim.id);
    return { status: 200, body: { ok: true } };
  } catch (e) {
    // Mislukt: claim vrijgeven zodat opnieuw proberen kan. Geen details naar de browser.
    console.error("Rapport versturen mislukt:", e?.message);
    await supabase.from("report_sends").delete().eq("id", claim.id);
    return fail(502, "verzendfout");
  }
}
