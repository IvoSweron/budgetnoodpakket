// Aggregatie: categoriescores, totaalscore (bevestigd en mogelijk) en volledigheid.

import { S } from "./evaluate";

// Afronden: half naar boven. Eerst op 6 decimalen, zodat rekenruis
// (67,4999999999 in plaats van 67,5) niet tot een andere uitkomst leidt.
export function roundHalfUp(x) {
  return Math.floor(Math.round(x * 1e6) / 1e6 + 0.5);
}

const KNOWN = new Set([S.BEVESTIGD, S.NIET_AANWEZIG]);

export function aggregate(items, model) {
  const cats = model.categories;
  const defs = model.items;

  const catResults = {};
  for (const [catKey, cat] of Object.entries(cats)) {
    const keys = Object.keys(defs).filter((k) => defs[k].category === catKey && items[k].status !== S.NVT);
    const wSum = keys.reduce((s, k) => s + defs[k].weight, 0);
    if (keys.length === 0 || wSum === 0) {
      catResults[catKey] = { applicable: false, weight: cat.weight };
      continue;
    }
    let lower = 0, upper = 0, known = 0;
    const itemWeights = {};
    for (const k of keys) {
      const w = defs[k].weight / wSum;
      itemWeights[k] = w;
      lower += w * items[k].lower;
      upper += w * items[k].upper;
      if (KNOWN.has(items[k].status)) known += w;
    }
    catResults[catKey] = { applicable: true, weight: cat.weight, lower: 100 * lower, upper: 100 * upper, known, itemWeights };
  }

  const applicableCats = Object.entries(catResults).filter(([, c]) => c.applicable);
  const catWSum = applicableCats.reduce((s, [, c]) => s + c.weight, 0);
  let lower = 0, upper = 0, completeness = 0;
  for (const [, c] of applicableCats) {
    const W = c.weight / catWSum;
    c.effectiveWeight = W;
    lower += W * c.lower;
    upper += W * c.upper;
    completeness += W * c.known;
  }

  return {
    catResults,
    scoreConfirmed: roundHalfUp(lower),
    scorePossible: roundHalfUp(upper),
    scoreConfirmedExact: lower,
    scorePossibleExact: upper,
    completeness,
  };
}
