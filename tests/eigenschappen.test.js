// Eigenschapstests: regels die voor élk huishouden moeten gelden,
// gecontroleerd op duizenden reproduceerbare willekeurige huishoudens.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { computeResult as computeCurrent } from "../lib/dq72";
// Regressietests voor DQ-72 v1.0.
const computeResult = (f, v = "1.0") => computeCurrent(f, v);
import { rng, willekeurigHuishouden } from "./helpers";

const N = 2000;
const clone = (x) => structuredClone(x);
const exact = (f) => {
  const r = computeResult(f);
  const lo = r.audit.reduce((s, a) => s + a.contributionConfirmed, 0);
  const hi = r.audit.reduce((s, a) => s + a.contributionPossible, 0);
  return { r, lo, hi };
};

function* huishoudens(seed) {
  const r = rng(seed);
  for (let i = 0; i < N; i++) yield [r, willekeurigHuishouden(r)];
}

describe("Eigenschappen", () => {
  it("E01 Scores binnen 0–100, ondergrens ≤ bovengrens, volledigheid 0–1", () => {
    for (const [, f] of huishoudens(1)) {
      const r = computeResult(f);
      expect(r.scoreConfirmed).toBeGreaterThanOrEqual(0);
      expect(r.scorePossible).toBeLessThanOrEqual(100);
      expect(r.scoreConfirmed).toBeLessThanOrEqual(r.scorePossible);
      expect(r.completeness).toBeGreaterThanOrEqual(0);
      expect(r.completeness).toBeLessThanOrEqual(1);
      for (const c of Object.values(r.categories)) if (c.applicable) {
        expect(c.scoreConfirmed).toBeGreaterThanOrEqual(0);
        expect(c.scorePossible).toBeLessThanOrEqual(100);
      }
    }
  });

  it("E02 Effectieve gewichten tellen op tot 100%, ook na herverdeling", () => {
    for (const [, f] of huishoudens(2)) {
      const r = computeResult(f);
      const total = r.audit.reduce((s, a) => s + a.globalWeight, 0);
      expect(total).toBeCloseTo(1, 3);
    }
  });

  it("E03 Monotonie: meer bevestigde voorraad verlaagt de score nooit", () => {
    for (const [r, f] of huishoudens(3)) {
      const base = exact(f).lo;
      const g = clone(f);
      const pickOne = Math.floor(r() * 4);
      if (pickOne === 0 && g.drinkwater.liters !== null) g.drinkwater.liters += 5;
      if (pickOne === 1 && g.contant.amount !== null) g.contant.amount += 50;
      if (pickOne === 2 && g.voedsel.daysCold !== null) g.voedsel.daysCold += 1;
      if (pickOne === 3 && g.telefoon.charges !== null) g.telefoon.charges += 2;
      expect(exact(g).lo).toBeGreaterThanOrEqual(base - 1e-9);
    }
  });

  it("E04 'Weet ik niet' levert nooit een hogere bevestigde score op dan een bekend antwoord", () => {
    for (const [, f] of huishoudens(4)) {
      const known = exact(f).lo;
      const g = clone(f);
      if (g.drinkwater.liters !== null) g.drinkwater.liters = null;
      if (g.contant.amount !== null) g.contant.amount = null;
      if (g.hygiene && g.hygiene.level !== null) g.hygiene.level = null;
      expect(exact(g).lo).toBeLessThanOrEqual(known + 1e-9);
    }
  });

  it("E05 Niet van toepassing is neutraal: medische gegevens zonder afhankelijkheid veranderen niets", () => {
    for (const [, f] of huishoudens(5)) {
      const g = clone(f);
      g.dependencies = { dailyMedication: false, poweredDevice: false };
      const a = clone(g); delete a.medisch;
      const b = clone(g); b.medisch = { medicationDays: 0, deviceBackup: "geen" };
      expect(computeResult(a).scoreConfirmed).toBe(computeResult(b).scoreConfirmed);
    }
  });

  it("E06 Kritieke signalen blijven zichtbaar, ongeacht de score", () => {
    for (const [, f] of huishoudens(6)) {
      const g = clone(f);
      g.warmte = { level: 1, unsafeMethod: true };
      const r = computeResult(g);
      expect(r.flags.some((x) => x.level === "KRITIEK" && x.item === "warmte")).toBe(true);
      expect(r.label.key).not.toBe("voorbereid");
    }
  });

  it("E07 Reproduceerbaar: dezelfde invoer geeft exact dezelfde uitslag en audit trail", () => {
    for (const [, f] of huishoudens(7)) {
      expect(JSON.stringify(computeResult(clone(f)))).toBe(JSON.stringify(computeResult(clone(f))));
    }
  });

  it("E08 Prijzen en productgegevens beïnvloeden de score niet", () => {
    for (const [, f] of huishoudens(8)) {
      const g = clone(f);
      g.prijzen = { drinkwater: 0.3, radio: 25 };
      g.affiliate = true;
      expect(computeResult(g).scoreConfirmed).toBe(computeResult(f).scoreConfirmed);
    }
    // De rekenkern mag geen productcode importeren.
    const dir = join(__dirname, "..", "lib", "dq72");
    for (const file of readdirSync(dir).filter((x) => x.endsWith(".js"))) {
      expect(readFileSync(join(dir, file), "utf8")).not.toMatch(/products|prijs|affiliate/i);
    }
  });

  it("E09 Geen dubbele telling: een powerbank voor het hulpmiddel telt niet ook voor telefoons", () => {
    for (const [, f] of huishoudens(9)) {
      const g = clone(f);
      g.dependencies = { ...g.dependencies, poweredDevice: true };
      g.medisch = { ...g.medisch, deviceBackup: "powerbank" };
      g.telefoon = { charges: 100, charged: true, viaCar: false };
      const t = computeResult(g).audit.find((a) => a.item === "telefoon");
      if (t.status !== "niet_van_toepassing") expect(t.coverageConfirmed).toBe(0);
    }
  });

  it("E10 Volledigheid stijgt (of blijft gelijk) als een onzeker onderdeel wordt bevestigd", () => {
    for (const [, f] of huishoudens(10)) {
      const before = computeResult(f).completeness;
      const g = clone(f);
      g.ehbo = { present: true, checked: true };
      expect(computeResult(g).completeness).toBeGreaterThanOrEqual(before - 1e-9);
    }
  });
});
