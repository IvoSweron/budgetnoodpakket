// Verstuurt de gratis uitslag als pdf per e-mail (DQ-72 v1.1).
//
// Privacy en veiligheid:
// - Strikte invoercontrole (lib/validate.js); medische en dieetgegevens worden geweigerd.
// - Alleen voor een bestaande scan (geheime resultaatcode), binnen 24 uur.
// - De server rekent de uitslag opnieuw uit en controleert die tegen de
//   opgeslagen score: scherm en pdf zijn dus gelijk.
// - Limieten: per IP (HMAC) per uur, per scan max. 3 adressen, totaal per dag.
// - Hetzelfde adres krijgt per scan maar één e-mail (HMAC van scan + adres).
// - Het e-mailadres zelf wordt niet opgeslagen en niet gelogd. Geen marketing.

import { computeResult, VERSION_BY_NAME } from "../dq72";
import { buildReport } from "../dq72/report";
import { TOKEN_RE } from "../scanStore";
import { validateFacts, checkModelVersion } from "../validate";
import { pseudonym } from "../pseudonym";
import { hit, limitsFromEnv, reportsLast24h } from "../ratelimit";
import { renderReportPdf } from "./pdf";
import { activeProvider } from "./providers";

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export const MAX_PER_SCAN = 3;
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const ALLOWED_KEYS = ["email", "token", "facts", "website", "modelVersion"];

export const MESSAGES = {
  ongeldig_email: "Vul een geldig e-mailadres in.",
  ongeldige_aanvraag: "Er ging iets mis met je uitslag. Doe de scan opnieuw.",
  scan_niet_gevonden: "Je uitslag is niet gevonden. Doe de scan opnieuw.",
  verlopen: "Je kunt de pdf tot 24 uur na de scan aanvragen. Doe de scan opnieuw.",
  al_verstuurd: "De pdf is al naar dit e-mailadres verstuurd. Kijk ook in je map met ongewenste e-mail.",
  te_vaak: "De pdf van deze uitslag is al naar het maximale aantal adressen verstuurd.",
  te_vaak_ip: "Er zijn vanaf jouw internetverbinding het afgelopen uur al veel pdf's aangevraagd. Probeer het over een uur opnieuw.",
  daglimiet: "Er zijn vandaag al veel pdf's verstuurd. Probeer het morgen opnieuw.",
  niet_ingesteld: "Versturen per e-mail is nog niet beschikbaar. Probeer het later opnieuw.",
  verzendfout: "Het versturen is niet gelukt. Probeer het over een paar minuten opnieuw.",
};

const fail = (status, reason) => ({ status, body: { ok: false, reason, message: MESSAGES[reason] } });

export const emailHash = (secret, scanId, email) => pseudonym(secret, "email", `${scanId}:${email}`);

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

export function emailText(report) {
  return [
    "Hallo,",
    "",
    `In de bijlage vind je je gratis uitslag van de 72-uurs voorbereidingsscan van Budget Noodpakket. Je voorbereidingsscore is ${report.score} van 100.`,
    "",
    "Je hebt deze e-mail zelf aangevraagd op budgetnoodpakket.nl. We gebruiken je e-mailadres alleen om dit rapport te versturen en sturen je geen nieuwsbrieven.",
    "",
    "Hoe de score is berekend: https://budgetnoodpakket.nl/methode",
    "Bij acute nood: bel 112.",
    "",
    "Met vriendelijke groet,",
    "Budget Noodpakket",
  ].join("\n");
}

export const emailSubject = (report) => `Jouw voorbereidingsscore: ${report.score} van 100`;

export async function handleReportRequest(body, { supabase, env = process.env, fetchImpl = fetch, now = Date.now(), ip = "onbekend" } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "ongeldige_aanvraag");
  if (Object.keys(body).some((k) => !ALLOWED_KEYS.includes(k))) return fail(400, "ongeldige_aanvraag");

  // Honeypot: echte bezoekers laten dit veld leeg.
  if (body.website) return { status: 200, body: { ok: true } };

  const email = String(body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(400, "ongeldig_email");
  if (!TOKEN_RE.test(String(body.token || ""))) return fail(400, "ongeldige_aanvraag");
  if (!checkModelVersion(body.modelVersion)) return fail(400, "ongeldige_aanvraag");
  const v = validateFacts(body.facts);
  if (!v.ok) return fail(400, "ongeldige_aanvraag");

  const provider = activeProvider(env);
  if (!provider || !supabase || !env.PSEUDONYM_SECRET) return fail(503, "niet_ingesteld");

  const limits = limitsFromEnv(env);
  const ipHash = pseudonym(env.PSEUDONYM_SECRET, "ip", ip);
  const rl = await hit(supabase, { bucket: "report", keyHash: ipHash, limit: limits.reportsPerIpPerHour, now });
  if (!rl.ok) return rl.error ? fail(503, "verzendfout") : fail(429, "te_vaak_ip");

  const today = await reportsLast24h(supabase, now);
  if (today === null) return fail(503, "verzendfout");
  if (today >= limits.reportsPerDay) return fail(429, "daglimiet");

  const { data: scan, error } = await supabase
    .from("scans")
    .select("id, score_confirmed, model_version, assessed_at")
    .eq("result_token", body.token)
    .maybeSingle();
  if (error || !scan) return fail(404, "scan_niet_gevonden");
  if (scan.assessed_at && now - new Date(scan.assessed_at).getTime() > MAX_AGE_MS) return fail(410, "verlopen");
  if (scan.model_version !== body.modelVersion) return fail(400, "ongeldige_aanvraag");

  let result;
  try { result = computeResult(v.facts, VERSION_BY_NAME[body.modelVersion]); } catch { return fail(400, "ongeldige_aanvraag"); }
  if (result.scoreConfirmed !== scan.score_confirmed) return fail(400, "ongeldige_aanvraag");

  const { count } = await supabase.from("report_sends").select("id", { count: "exact", head: true }).eq("scan_id", scan.id);
  if ((count ?? 0) >= MAX_PER_SCAN) return fail(429, "te_vaak");

  // Eerst claimen, dan versturen: zo kan dezelfde aanvraag nooit twee keer weg.
  const hash = emailHash(env.PSEUDONYM_SECRET, scan.id, email);
  const { data: claim, error: claimError } = await supabase
    .from("report_sends").insert({ scan_id: scan.id, email_hash: hash }).select("id").single();
  if (claimError) {
    if (claimError.code === "23505") return fail(409, "al_verstuurd");
    console.error("Rapport: registreren mislukt:", claimError.code);
    return fail(502, "verzendfout");
  }

  try {
    const report = buildReport(result, { assessedAt: scan.assessed_at });
    const pdf = await renderReportPdf(report);
    const providerId = await provider.send({
      env,
      from: env.REPORT_FROM_EMAIL || "Budget Noodpakket <info@budgetnoodpakket.nl>",
      to: email,
      subject: emailSubject(report),
      html: emailHtml(report),
      text: emailText(report),
      pdf,
      idempotencyKey: `uitslag-${hash}`,
      fetchImpl,
    });
    await supabase.from("report_sends").update({ provider_id: String(providerId).slice(0, 200) }).eq("id", claim.id);
    return { status: 200, body: { ok: true } };
  } catch (e) {
    // Mislukt: claim vrijgeven zodat opnieuw proberen kan. Geen adres of details in log of browser.
    console.error("Rapport versturen mislukt:", e?.provider || "", e?.status || "", String(e?.message || "").slice(0, 160));
    await supabase.from("report_sends").delete().eq("id", claim.id);
    return fail(502, "verzendfout");
  }
}
