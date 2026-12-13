// Opslaan van een scan (DQ-72 v1.1). Alleen het actuele formaat wordt
// geaccepteerd: { modelVersion: "DQ-72 v1.1", facts } met strikt
// gecontroleerde velden. Het oude v0.1-formaat bestaat niet meer.

import { computeResult, VERSION_BY_NAME } from "./dq72";
import { buildScanRecord } from "./scanStore";
import { validateFacts, checkModelVersion } from "./validate";
import { pseudonym } from "./pseudonym";
import { hit, limitsFromEnv } from "./ratelimit";

export const SCAN_KEYS = ["modelVersion", "facts"];

export const SCAN_MESSAGES = {
  ongeldige_aanvraag: "Je antwoorden konden niet worden verwerkt. Doe de scan opnieuw.",
  te_vaak_ip: "Er zijn vanaf jouw internetverbinding het afgelopen uur al veel scans opgeslagen. Je uitslag staat hieronder, maar is niet bewaard.",
};

const bad = (reason, status = 400) => ({ status, body: { ok: false, reason, message: SCAN_MESSAGES[reason] || SCAN_MESSAGES.ongeldige_aanvraag } });

export async function handleScanRequest(body, { supabase, env = process.env, ip = "onbekend", now = Date.now() } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return bad("ongeldige_aanvraag");
  if (Object.keys(body).some((k) => !SCAN_KEYS.includes(k))) return bad("ongeldige_aanvraag");
  if (!checkModelVersion(body.modelVersion)) return bad("ongeldige_aanvraag");
  const v = validateFacts(body.facts);
  if (!v.ok) return bad("ongeldige_aanvraag");

  let result;
  try {
    result = computeResult(v.facts, VERSION_BY_NAME[body.modelVersion]);
  } catch {
    return bad("ongeldige_aanvraag");
  }

  if (!supabase) return { status: 200, body: { result, token: null, stored: false } };

  if (env.PSEUDONYM_SECRET) {
    const limits = limitsFromEnv(env);
    const rl = await hit(supabase, { bucket: "scan", keyHash: pseudonym(env.PSEUDONYM_SECRET, "ip", ip), limit: limits.scansPerIpPerHour, now });
    // Bij een storing van de limiettabel slaan we de scan toch op (de e-mail
    // blijft in dat geval wel geblokkeerd, zie lib/report/send.js).
    if (!rl.ok && !rl.error) return { status: 429, body: { result, token: null, stored: false, reason: "te_vaak_ip", message: SCAN_MESSAGES.te_vaak_ip } };
  } else {
    console.error("Scan: PSEUDONYM_SECRET ontbreekt, limiet per IP niet actief");
  }

  const record = buildScanRecord(v.facts, result);
  const { data, error } = await supabase.from("scans").insert(record).select("id").single();
  if (error) {
    console.error("Scan opslaan mislukt:", error.code);
    return { status: 200, body: { result, token: null, id: null, stored: false } };
  }
  return { status: 200, body: { result, token: record.result_token, id: data.id, stored: true } };
}
