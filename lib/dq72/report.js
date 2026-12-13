// Eén samenvatting van een uitslag, gebruikt door het scherm én de pdf.
// Zo tonen beide altijd precies hetzelfde.

import { shortageText } from "./present";
import { FLAG_ACTIONS } from "./config/v1.0/tips";
import { ITEM_ADVICE } from "./config/v1.0/advice";
import { NATIONAL_INFO } from "./national";

const LABELS = { voorbereid: "Voorbereid", op_weg: "Op weg", basis: "Basis", kwetsbaar: "Kwetsbaar" };

// Tekorten, gerangschikt op ernst: eerst onderdelen met een kritiek signaal,
// daarna op het aantal punten dat er te winnen is. Nooit aangevuld tot drie.
export function rankedShortages(result, n = 3) {
  const criticalByItem = {};
  for (const f of result.flags || []) {
    if (f.item === "medisch") continue; // medische signalen staan nooit in pdf of e-mail
    if (f.level === "KRITIEK" && !criticalByItem[f.item]) criticalByItem[f.item] = f;
  }
  const seen = new Set();
  const list = [];
  for (const a of result.audit || []) {
    if (a.redacted || a.item === "medisch" || seen.has(a.item)) continue;
    const critical = criticalByItem[a.item];
    const shortage = (a.status === "bevestigd" || a.status === "niet_aanwezig") && a.coverageConfirmed < 1 && a.globalWeight > 0;
    if (!critical && !shortage) continue;
    seen.add(a.item);
    list.push({
      item: a.item,
      label: a.label,
      critical: Boolean(critical),
      text: critical ? critical.message : shortageText(a),
      gainPoints: Math.round(100 * (a.globalWeight || 0) * (1 - (a.coverageConfirmed ?? 0)) * 10) / 10,
    });
  }
  // Kritieke signalen bij onderdelen die niet in de audit staan
  for (const [item, f] of Object.entries(criticalByItem)) {
    if (!seen.has(item)) list.push({ item, label: item, critical: true, text: f.message, gainPoints: 0 });
  }
  return list
    .sort((x, y) => Number(y.critical) - Number(x.critical) || y.gainPoints - x.gainPoints)
    .slice(0, n)
    .map((s, i) => ({ ...s, advice: i === 0 ? (s.critical && FLAG_ACTIONS[s.item]) || ITEM_ADVICE[s.item] || null : null }));
}

export function buildReport(result, { assessedAt = null } = {}) {
  const labelKey = typeof result.label === "string" ? result.label : result.label?.key;
  const categories = Object.values(result.categories || {})
    .filter((c) => c.applicable !== false)
    .map((c) => ({ label: c.label, score: c.scoreConfirmed }));
  return {
    score: result.scoreConfirmed,
    scorePossible: result.scorePossible,
    provisional: Boolean(result.provisional),
    label: LABELS[labelKey] || null,
    labelKey: labelKey || null,
    critical: (result.flags || []).filter((f) => f.level === "KRITIEK" && f.item !== "medisch").map((f) => f.message),
    categories,
    shortages: rankedShortages(result, 3),
    national: NATIONAL_INFO,
    modelVersion: result.modelVersion || "DQ-72 v1.0",
    assessedAt,
  };
}

export function formatDate(d) {
  const date = d ? new Date(d) : new Date();
  return date.toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" });
}

export const SCORE_NOTE =
  "Gebaseerd op je eigen antwoorden. De score laat zien hoe goed je bent voorbereid op 72 uur zonder stroom, water of internet. Het is geen voorspelling van hoe lang je het volhoudt.";

// Vaste tekst in iedere pdf, voor iedereen gelijk (verraadt dus niets).
export const PDF_MEDICAL_NOTE =
  "Medische onderdelen staan om privacyredenen niet in dit rapport. Bekijk deze tijdens de scan op het scherm of bespreek je persoonlijke situatie met je huisarts of apotheek.";
