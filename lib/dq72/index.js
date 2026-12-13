// DQ-72 rekenkern. Eén ingang: computeResult(facts, modelVersion).
// Bevat geen schermen, geen database en geen productgegevens, zodat dezelfde
// invoer en modelversie altijd dezelfde uitslag geven.

import modelV1 from "./config/v1.0/model.json";
import modelV11 from "./config/v1.1/model.json";
import { stripLocalFacts } from "./split";
import { normalizeFacts } from "./facts";
import { evaluateItems, S } from "./evaluate";
import { evaluateFlags, LEVEL } from "./flags";
import { aggregate } from "./score";

export const MODELS = { "1.0": modelV1, "1.1": modelV11 };
export const CURRENT_VERSION = "1.1";
export const VERSION_BY_NAME = { "DQ-72 v1.0": "1.0", "DQ-72 v1.1": "1.1" };
export { S as STATUS, LEVEL };

export function getModel(version = CURRENT_VERSION) {
  const m = MODELS[version];
  if (!m) throw new Error(`Onbekende modelversie: ${version}`);
  return m;
}

export function computeResult(rawFacts, version = CURRENT_VERSION) {
  const model = getModel(version);
  // Vanaf v1.1 rekent de score nooit met medische of dieetgegevens, ook niet
  // als ze per ongeluk worden meegegeven.
  const input = model.localOnlyFacts ? stripLocalFacts(rawFacts) : rawFacts;
  const facts = normalizeFacts(input);
  const items = evaluateItems(facts, model);
  const flags = evaluateFlags(facts, items, model);
  const agg = aggregate(items, model);

  const critical = flags.filter((f) => f.level === LEVEL.KRITIEK);
  const labels = model.designChoices.labels.value;
  let label = labels.find((l) => agg.scoreConfirmed >= l.min);
  if (critical.length > 0 && label.key === "voorbereid") label = labels.find((l) => l.key === "op_weg");

  // Audit trail: per onderdeel alles wat nodig is om de score na te rekenen.
  const audit = Object.entries(model.items).map(([key, def]) => {
    const it = items[key];
    const cat = agg.catResults[def.category];
    const wInCat = cat.applicable && it.status !== S.NVT ? cat.itemWeights[key] : 0;
    const globalW = cat.applicable ? wInCat * cat.effectiveWeight : 0;
    return {
      item: key,
      label: def.label,
      category: def.category,
      type: def.type,
      status: it.status,
      need: it.need ?? null,
      unit: it.unit ?? null,
      available: it.available ?? null,
      shortage: it.shortage ?? null,
      reserve: it.reserve ?? null,
      coverageConfirmed: round4(it.lower),
      coveragePossible: round4(it.upper),
      weightInCategory: round4(def.weight),
      effectiveWeightInCategory: round4(wInCat),
      globalWeight: round4(globalW),
      contributionConfirmed: round4(100 * globalW * it.lower),
      contributionPossible: round4(100 * globalW * it.upper),
      guideline: it.guideline ? model.guidelines[it.guideline] : null,
      dependencies: it.dependencies,
      notes: it.notes,
      flags: flags.filter((f) => f.item === key).map((f) => f.level),
    };
  });

  const categories = Object.fromEntries(
    Object.entries(agg.catResults).map(([k, c]) => [
      k,
      c.applicable
        ? { label: model.categories[k].label, applicable: true, weight: model.categories[k].weight, effectiveWeight: round4(c.effectiveWeight), scoreConfirmed: Math.round(c.lower), scorePossible: Math.round(c.upper), completeness: round4(c.known) }
        : { label: model.categories[k].label, applicable: false, weight: model.categories[k].weight },
    ])
  );

  const uncertainties = audit
    .filter((a) => a.status === S.ONBEKEND || a.status === S.NIET_GECONTROLEERD)
    .map((a) => ({ item: a.item, label: a.label, status: a.status, possibleGainPoints: round4(a.contributionPossible - a.contributionConfirmed) }))
    .sort((a, b) => b.possibleGainPoints - a.possibleGainPoints);

  return {
    modelVersion: model.modelVersion,
    scoreConfirmed: agg.scoreConfirmed,
    scorePossible: agg.scorePossible,
    completeness: round4(agg.completeness),
    provisional: agg.completeness < model.designChoices.provisionalBelowCompleteness.value,
    label: { key: label.key, label: label.label },
    categories,
    flags,
    criticalCount: critical.length,
    uncertainties,
    audit,
  };
}

function round4(x) {
  return Math.round(x * 10000) / 10000;
}
