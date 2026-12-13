// Omzetten van een DQ-72-uitslag naar een databaserij, en terug.
// Hier staan de privacyregels: medische gegevens worden niet opgeslagen
// (besluit 6, 12 december 2026).

import { randomBytes } from "node:crypto";
import { stripLocalFacts } from "./dq72/split";

export const TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;

// 24 willekeurige bytes = 32 tekens base64url. Niet te raden en niet afgeleid van het scan-ID.
export function newResultToken() {
  return randomBytes(24).toString("base64url");
}

const MEDICAL_NOTE = "Medische gegevens worden niet opgeslagen (privacybesluit).";

// Verwijdert alles waaruit een medische afhankelijkheid valt af te leiden.
export function redactMedical(facts, result) {
  // Vanaf v1.1 komen medische en dieetgegevens hier niet eens meer binnen;
  // voor de zekerheid worden ze ook hier weggehaald.
  const safeFacts = stripLocalFacts(facts || {});
  const audit = (result.audit || []).map((a) => scrubMedicalNotes(a)).map((a) =>
    a.item === "medisch" ? { item: "medisch", label: a.label, category: a.category, redacted: true, note: MEDICAL_NOTE } : a
  );
  return {
    facts: { ...safeFacts, medicalRedacted: true },
    audit,
    flags: (result.flags || []).filter((f) => f.item !== "medisch" && !MEDICAL_TEXT.test(`${f.message} ${f.title || ""}`)),
    uncertainties: (result.uncertainties || []).filter((u) => u.item !== "medisch"),
  };
}

// Verwijdert toelichtingen waaruit een medische afhankelijkheid valt af te
// leiden (zoals de powerbank voor een medisch hulpmiddel in v1.0).
const MEDICAL_TEXT = /medisch|medicijn|hulpmiddel|allergie|dieet|bijzondere voeding/i;
function scrubMedicalNotes(a) {
  if (a.item === "medisch") return a;
  return {
    ...a,
    dependencies: (a.dependencies || []).filter((d) => !MEDICAL_TEXT.test(d)),
    notes: (a.notes || []).filter((n) => !MEDICAL_TEXT.test(n)),
  };
}

export function buildScanRecord(facts, result, token = newResultToken()) {
  const safe = redactMedical(facts, result);
  return {
    model_version: result.modelVersion,
    assessed_at: new Date().toISOString(),
    facts: safe.facts,
    audit: safe.audit,
    score_confirmed: result.scoreConfirmed,
    score_possible: result.scorePossible,
    completeness: result.completeness,
    provisional: result.provisional,
    label: result.label?.key ?? null,
    critical_flags: safe.flags,
    uncertainties: safe.uncertainties,
    category_scores: result.categories,
    total_score: result.scoreConfirmed,
    risk_level: result.label?.key ?? null,
    result_token: token,
  };
}

// Wat de privélink teruggeeft. Bewust zonder e-mail of interne ID's.
export function publicResult(row) {
  if (!row) return null;
  return {
    modelVersion: row.model_version,
    assessedAt: row.assessed_at,
    scoreConfirmed: row.score_confirmed,
    scorePossible: row.score_possible,
    completeness: row.completeness === null ? null : Number(row.completeness),
    provisional: row.provisional,
    label: row.label,
    categories: row.category_scores,
    flags: row.critical_flags,
    uncertainties: row.uncertainties,
    audit: row.audit,
  };
}
