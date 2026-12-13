// Scenariotests: vaste invoer, vaste verwachte uitkomst.
import { describe, it, expect } from "vitest";
import { computeResult as computeCurrent, getModel as getModelAny } from "../lib/dq72";
// Regressietests voor DQ-72 v1.0 (blijft bestaan voor oude uitslagen en de lokale medische check).
const computeResult = (f, v = "1.0") => computeCurrent(f, v);
const getModel = (v = "1.0") => getModelAny(v);
import { volledigVoorbereid, voorbeeldGezin } from "./helpers";

const levels = (r) => r.flags.map((f) => `${f.level}:${f.item}`);
const audit = (r, item) => r.audit.find((a) => a.item === item);

describe("Scenario's", () => {
  it("S01 Eenpersoonshuishouden, alles bevestigd voldoende → 100, volledig, geen signalen", () => {
    const r = computeResult(volledigVoorbereid());
    expect(r.scoreConfirmed).toBe(100);
    expect(r.scorePossible).toBe(100);
    expect(r.completeness).toBe(1);
    expect(r.flags).toHaveLength(0);
    expect(r.label.key).toBe("voorbereid");
  });

  it("S02 Rekenvoorbeeld gezin 2+2 → bevestigd 37, mogelijk 50, volledigheid 83,5%, KRITIEK water", () => {
    const r = computeResult(voorbeeldGezin());
    expect(r.scoreConfirmed).toBe(37);
    expect(r.scorePossible).toBe(50);
    expect(r.completeness).toBeCloseTo(0.835, 4);
    expect(levels(r)).toContain("KRITIEK:drinkwater");
    expect(audit(r, "drinkwater").need).toBe(36);
    expect(audit(r, "drinkwater").shortage).toBe(24);
    expect(audit(r, "contant").need).toBe(200);
    expect(audit(r, "medisch").status).toBe("niet_van_toepassing");
  });

  it("S03 Huishouden met hond zonder voer → aandachtspunt en lagere voedseldekking", () => {
    const f = volledigVoorbereid({ adults: 2, pets: 1, phones: 2, cooking: "gas" });
    f.voedsel.petSupplyDays = 0;
    const r = computeResult(f);
    expect(levels(r)).toContain("AANDACHTSPUNT:voedsel");
    expect(audit(r, "voedsel").coverageConfirmed).toBe(0);
    expect(r.scoreConfirmed).toBeLessThan(100);
  });

  it("S04 Hulpmiddel op stroom zonder back-up → KRITIEK, nooit label 'Voorbereid'", () => {
    const f = volledigVoorbereid();
    f.dependencies = { poweredDevice: true };
    f.medisch = { deviceBackup: "geen" };
    const r = computeResult(f);
    expect(levels(r)).toContain("KRITIEK:medisch");
    expect(r.scoreConfirmed).toBeGreaterThanOrEqual(80);
    expect(r.label.key).not.toBe("voorbereid");
  });

  it("S05 Alles 'weet ik niet' → bevestigd 0, voorlopig, signalen 'niet vastgesteld'", () => {
    const f = { household: { adults: 2, phones: 2 }, drinkwater: { liters: null }, voedsel: { daysCold: null, daysCook: null }, warmte: { level: null } };
    const r = computeResult(f);
    expect(r.scoreConfirmed).toBe(0);
    expect(r.scorePossible).toBe(100);
    expect(r.completeness).toBe(0);
    expect(r.provisional).toBe(true);
    expect(levels(r)).toEqual(expect.arrayContaining(["NIET_VASTGESTELD:drinkwater", "NIET_VASTGESTELD:voedsel", "NIET_VASTGESTELD:warmte"]));
  });

  it("S06 Medicijnen niet van toepassing → gewichten herverdeeld binnen gezondheid", () => {
    const f = volledigVoorbereid();
    f.ehbo = { present: false };
    const r = computeResult(f);
    expect(audit(r, "medisch").status).toBe("niet_van_toepassing");
    expect(audit(r, "ehbo").effectiveWeightInCategory).toBe(0.5);
    expect(audit(r, "hygiene").effectiveWeightInCategory).toBe(0.5);
    expect(r.categories.gezondheid.scoreConfirmed).toBe(50);
  });

  it("S07 Lege powerbank → telefoon niet aanwezig, geen punten", () => {
    const f = volledigVoorbereid();
    f.telefoon = { charges: 0, charged: true };
    const r = computeResult(f);
    expect(audit(r, "telefoon").status).toBe("niet_aanwezig");
    expect(audit(r, "telefoon").coverageConfirmed).toBe(0);
  });

  it("S08 Barbecue binnen als verwarming → warmte 0 en KRITIEK", () => {
    const f = volledigVoorbereid();
    f.warmte = { level: 1, unsafeMethod: true };
    const r = computeResult(f);
    expect(audit(r, "warmte").coverageConfirmed).toBe(0);
    expect(levels(r)).toContain("KRITIEK:warmte");
  });

  it("S09 Regenton als drinkwaterbron → geen bevestigde dekking en KRITIEK", () => {
    const f = volledigVoorbereid();
    f.drinkwater = { liters: 0, unsafeSourcePlanned: true };
    const r = computeResult(f);
    expect(audit(r, "drinkwater").coverageConfirmed).toBe(0);
    expect(levels(r)).toContain("KRITIEK:drinkwater");
  });

  it("S10 40 liter bij behoefte 36 → 100%, reserve 4 liter, geen extra punten", () => {
    const f = volledigVoorbereid({ adults: 2, kids3_12: 2, phones: 2, cooking: "gas" });
    f.drinkwater = { liters: 40 };
    const r = computeResult(f);
    expect(audit(r, "drinkwater").coverageConfirmed).toBe(1);
    expect(audit(r, "drinkwater").reserve).toBe(4);
    expect(r.scoreConfirmed).toBe(100);
  });

  it("S11 Eén powerbank voor hulpmiddel én telefoons → telefoons krijgen niets", () => {
    const f = volledigVoorbereid();
    f.dependencies = { poweredDevice: true };
    f.medisch = { deviceBackup: "powerbank" };
    const r = computeResult(f);
    expect(audit(r, "telefoon").coverageConfirmed).toBe(0);
    expect(audit(r, "telefoon").dependencies.join(" ")).toMatch(/medische hulpmiddel/);
    expect(levels(r)).toContain("AANDACHTSPUNT:medisch");
  });

  it("S12 Extreme invoer → geen fouten, score binnen 0–100", () => {
    const f = volledigVoorbereid({ adults: 999, kids3_12: -5, phones: 50, cooking: "raar" });
    f.drinkwater = { liters: -10 };
    f.contant = { amount: 1e12 };
    const r = computeResult(f);
    expect(r.scoreConfirmed).toBeGreaterThanOrEqual(0);
    expect(r.scoreConfirmed).toBeLessThanOrEqual(100);
    expect(audit(r, "contant").coverageConfirmed).toBe(1);
    expect(audit(r, "drinkwater").coverageConfirmed).toBe(0);
  });

  it("S13 Gekookt voedsel telt alleen met bevestigde kookvoorziening", () => {
    const f = volledigVoorbereid();
    f.voedsel = { daysCold: 1, daysCook: 2 };
    f.kookvoorziening = { status: "niet_aanwezig" };
    expect(audit(computeResult(f), "voedsel").coverageConfirmed).toBeCloseTo(1 / 3, 4);
    f.kookvoorziening = { status: "bevestigd" };
    expect(audit(computeResult(f), "voedsel").coverageConfirmed).toBe(1);
    f.kookvoorziening = { status: "niet_gecontroleerd" };
    const r = computeResult(f);
    expect(audit(r, "voedsel").coverageConfirmed).toBeCloseTo(1 / 3, 4);
    expect(audit(r, "voedsel").coveragePossible).toBe(1);
  });

  it("S14 Andere dranken tellen alleen in de mogelijke score, maximaal 25%", () => {
    const f = volledigVoorbereid({ adults: 4, phones: 1, cooking: "gas" });
    f.drinkwater = { liters: 0, otherDrinksLiters: 100 };
    const a = audit(computeResult(f), "drinkwater");
    expect(a.coverageConfirmed).toBe(0);
    expect(a.coveragePossible).toBe(0.25);
  });

  it("S15 Gewichten tellen op tot 100% (categorieën en per categorie)", () => {
    const m = getModel();
    const sum = (xs) => xs.reduce((s, x) => s + x, 0);
    expect(sum(Object.values(m.categories).map((c) => c.weight))).toBeCloseTo(1, 10);
    for (const cat of Object.keys(m.categories)) {
      expect(sum(Object.values(m.items).filter((i) => i.category === cat).map((i) => i.weight))).toBeCloseTo(1, 10);
    }
  });

  it("S16 Afronding: half naar boven", async () => {
    const { roundHalfUp } = await import("../lib/dq72/score");
    expect(roundHalfUp(67.5)).toBe(68);
    expect(roundHalfUp(67.4999999999)).toBe(68); // rekenruis van 67,5 telt als 67,5
    expect(roundHalfUp(67.49)).toBe(67);
    expect(roundHalfUp(37.25)).toBe(37);
  });

  it("S17 Modelversie wordt vastgelegd; onbekende versie geeft een fout", () => {
    expect(computeResult(volledigVoorbereid()).modelVersion).toBe("DQ-72 v1.0");
    expect(() => computeResult(volledigVoorbereid(), "9.9")).toThrow(/Onbekende modelversie/);
  });
});

describe("Scenario's (aanvulling stap 3)", () => {
  it("S18 Bekende hoeveelheid drinkwater plus andere dranken → status bevestigd, niet onzeker", () => {
    const f = volledigVoorbereid({ adults: 4, phones: 1, cooking: "gas" });
    f.drinkwater = { liters: 12, otherDrinksLiters: 8 };
    const r = computeResult(f);
    expect(audit(r, "drinkwater").status).toBe("bevestigd");
    expect(r.uncertainties.map((u) => u.item)).not.toContain("drinkwater");
    expect(audit(r, "drinkwater").coveragePossible).toBeGreaterThan(audit(r, "drinkwater").coverageConfirmed);
  });
});
