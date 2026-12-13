// Lokale medische check (DQ-72 v1.1).
//
// Draait uitsluitend in de browser. De invoer (medische afhankelijkheden en
// dieet/allergie) wordt nooit verstuurd of bewaard. De beoordeling gebruikt
// de bestaande, gecontroleerde regels en teksten van het model (v1.0), zodat
// er geen nieuwe medische adviezen bijkomen.

import { computeResult } from "./index";
import { LEVEL } from "./flags";

const MEDICAL_TEXT = /medisch|medicijn|hulpmiddel/i;
const DIET_TEXT = /bijzondere voeding/i;
const ORDER = { [LEVEL.KRITIEK]: 0, [LEVEL.AANDACHT]: 1, [LEVEL.NIET_VASTGESTELD]: 2 };

export function localMedicalCheck(fullFacts = {}) {
  const dep = fullFacts.dependencies || {};
  const hasMedication = Boolean(dep.dailyMedication);
  const hasDevice = Boolean(dep.poweredDevice);
  const hasDiet = fullFacts.household?.specialDiet === true;
  const applicable = hasMedication || hasDevice || hasDiet;
  if (!applicable) return { applicable: false, points: [], criticalCount: 0 };

  // Volledige v1.0-beoordeling, alleen lokaal; we gebruiken er uitsluitend
  // de medische en dieetsignalen en de powerbank-toelichting uit.
  const full = computeResult(fullFacts, "1.0");
  const points = full.flags
    .filter((f) => f.item === "medisch" || (f.item === "voedsel" && DIET_TEXT.test(f.message)))
    .map((f) => ({ level: f.level, message: f.message }));

  const phone = full.audit.find((a) => a.item === "telefoon");
  for (const d of phone?.dependencies || []) {
    if (MEDICAL_TEXT.test(d)) points.push({ level: LEVEL.AANDACHT, message: `${d}.` });
  }

  points.sort((a, b) => (ORDER[a.level] ?? 9) - (ORDER[b.level] ?? 9));
  return {
    applicable: true,
    points,
    criticalCount: points.filter((p) => p.level === LEVEL.KRITIEK).length,
  };
}
