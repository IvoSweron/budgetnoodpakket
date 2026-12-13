// Tests voor de presentatie van de uitslag en de berekeningstoelichting.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computeResult } from "../lib/dq72";
import { topShortages, explanation, contributionTotal, fmt } from "../lib/dq72/present";
import { buildScanRecord, publicResult } from "../lib/scanStore";
import { voorbeeldGezin, volledigVoorbereid } from "./helpers";

describe("Uitslag", () => {
  it("U01 Drie belangrijkste tekorten voor het voorbeeldgezin → drinkwater met 24 liter tekort bovenaan", () => {
    const top = topShortages(computeResult(voorbeeldGezin()), 3);
    expect(top).toHaveLength(3);
    expect(top[0].item).toBe("drinkwater");
    expect(top[0].text).toBe("12 liter van de 36 liter — nog 24 liter nodig");
    for (let i = 1; i < top.length; i++) expect(top[i - 1].gainPoints).toBeGreaterThanOrEqual(top[i].gainPoints);
  });

  it("U02 Onzekere onderdelen staan niet bij de tekorten → alleen bevestigde of ontbrekende onderdelen", () => {
    const r = computeResult(voorbeeldGezin());
    const unsure = new Set(r.uncertainties.map((u) => u.item));
    for (const s of topShortages(r, 19)) expect(unsure.has(s.item)).toBe(false);
  });

  it("U03 Volledig voorbereid → geen tekorten", () => {
    expect(topShortages(computeResult(volledigVoorbereid()))).toHaveLength(0);
  });

  it("U04 Berekeningstoelichting (v1.1) → 6 categorieën, 18 onderdelen, bijdragen tellen op tot de score", () => {
    const r = computeResult(voorbeeldGezin());
    const groups = explanation(r);
    expect(groups).toHaveLength(6);
    expect(groups.reduce((s, g) => s + g.rows.length, 0)).toBe(18);
    expect(Math.round(contributionTotal(r))).toBe(r.scoreConfirmed);
    const water = groups.find((g) => g.key === "water_voedsel").rows.find((x) => x.item === "drinkwater");
    expect(water.need).toBe("36 liter");
    expect(water.guideline.origin).toBe("officieel");
  });

  it("U05 Oude v1.0-uitslag (privélink) → toelichting werkt, medisch onderdeel gemarkeerd als niet opgeslagen", () => {
    const f = volledigVoorbereid();
    f.dependencies = { dailyMedication: true };
    f.medisch = { medicationDays: 3 };
    const r = computeResult(f, "1.0");
    const rec = buildScanRecord(f, r, "B".repeat(32));
    const saved = publicResult({ ...rec, completeness: String(rec.completeness) });
    const med = explanation(saved).find((g) => g.key === "gezondheid").rows.find((x) => x.item === "medisch");
    expect(med.redacted).toBe(true);
    expect(saved.scoreConfirmed).toBe(r.scoreConfirmed);
    expect(topShortages(saved).some((s) => s.item === "medisch")).toBe(false);
  });

  it("U06 Bedragen netjes geformatteerd → euro's en liters in het Nederlands", () => {
    expect(fmt(200, "euro")).toBe("€200");
    expect(fmt(1500, "euro")).toBe("€1.500");
    expect(fmt(12.5, "liter")).toBe("12,5 liter");
    expect(fmt(null, "liter")).toBe("onbekend");
  });

  it("U07 Privélinkpagina wordt niet geïndexeerd → robots noindex", () => {
    const src = readFileSync(join(__dirname, "..", "app", "uitslag", "[token]", "page.js"), "utf8");
    expect(src).toMatch(/index: false/);
  });

  it("U08 Geen belofte van e-mail die nog niet wordt verstuurd", () => {
    const src = readFileSync(join(__dirname, "..", "components", "ResultView.js"), "utf8");
    expect(src).not.toMatch(/Je ontvangt je uitslag/);
  });
});

describe("Uitslag (weergave)", () => {
  it("U09 Niet van toepassing → geen dekking of gewicht getoond", () => {
    const f = volledigVoorbereid({ adults: 1, phones: 0, cooking: "gas" });
    const row = explanation(computeResult(f)).find((g) => g.key === "energie").rows.find((x) => x.item === "telefoon");
    expect(row.notApplicable).toBe(true);
    expect(row.coverage).toBeNull();
    expect(row.weightInCategory).toBeNull();
  });

  it("U10 Percentages met komma → 35,7%", () => {
    const f = volledigVoorbereid({ adults: 1, phones: 0, cooking: "gas" });
    const row = explanation(computeResult(f)).find((g) => g.key === "energie").rows.find((x) => x.item === "verlichting");
    expect(row.weightInCategory).toBe("35,7%");
  });

  it("U11 Medicijnen in een oude v1.0-uitslag → geen verwarrende 'aanwezig: onbekend'", () => {
    const f = volledigVoorbereid();
    f.dependencies = { dailyMedication: true };
    f.medisch = { medicationDays: 3 };
    const row = explanation(computeResult(f, "1.0")).find((g) => g.key === "gezondheid").rows.find((x) => x.item === "medisch");
    expect(row.need).toBeNull();
  });
});
