// Tests voor de methodologie: voorbeelden kloppen met de rekenkern en de pagina's
// gebruiken de modelconfiguratie in plaats van overgetypte getallen.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computeResult, getModel } from "../lib/dq72";
import { EXAMPLES } from "../lib/dq72/examples";
import { voorbeeldGezin } from "./helpers";

const src = (p) => readFileSync(join(__dirname, "..", p), "utf8");
const DISCLAIMER = "De gewichten en scoregrenzen zijn ontwerpkeuzes en zijn nog niet wetenschappelijk";

describe("Methodologie", () => {
  it("M01 Voorbeeld 1 (alleenstaand, alles op orde) → score 100, geen signalen", () => {
    const r = computeResult(EXAMPLES[0].facts);
    expect(r.scoreConfirmed).toBe(100);
    expect(r.flags).toHaveLength(0);
  });

  it("M02 Voorbeeld 2 (gezin) → zelfde uitkomst als het rekenvoorbeeld in de tests: 37 / 50", () => {
    const a = computeResult(EXAMPLES[1].facts);
    const b = computeResult(voorbeeldGezin());
    expect(a.scoreConfirmed).toBe(37);
    expect(a.scorePossible).toBe(50);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("M03 Voorbeeld 3 (hulpmiddel zonder back-up, v1.1) → hoge score zonder medisch; lokale check toont 1 KRITIEK", async () => {
    const { localMedicalCheck } = await import("../lib/dq72/local-medical");
    const r = computeResult(EXAMPLES[2].facts);
    expect(r.modelVersion).toBe("DQ-72 v1.1");
    expect(r.scoreConfirmed).toBeGreaterThanOrEqual(80);
    expect(r.criticalCount).toBe(0);
    expect(localMedicalCheck(EXAMPLES[2].facts).criticalCount).toBe(1);
  });

  it("M04 Uitslag en beide methodologiepagina's tonen dezelfde verplichte verantwoordingstekst", async () => {
    const { DISCLAIMER: text } = await import("../lib/dq72/disclaimer");
    expect(text).toContain(DISCLAIMER);
    for (const p of ["app/methode/page.js", "app/methode/technisch/page.js", "components/ResultView.js"]) {
      expect(src(p)).toMatch(/\{DISCLAIMER\}/);
    }
  });

  it("M05 Technische methodologie heeft alle 21 hoofdstukken", () => {
    const s = src("app/methode/technisch/page.js");
    for (let i = 1; i <= 21; i++) expect(s).toMatch(new RegExp(`<h2>${i}\\. `));
  });

  it("M06 Gewichten en grenzen komen uit de modelconfiguratie, niet overgetypt", () => {
    const s = src("app/methode/technisch/page.js");
    expect(s).toMatch(/m\.categories/);
    expect(s).toMatch(/m\.items/);
    expect(s).toMatch(/criticalRules/);
    expect(s).not.toMatch(/"30%"|"45%"/);
  });

  it("M07 Elke officiële richtlijn heeft een bron-URL en raadpleegdatum", () => {
    for (const [k, gl] of Object.entries(getModel().guidelines)) {
      if (gl.origin === "officieel") {
        expect(gl.url, k).toMatch(/^https:\/\//);
        expect(gl.checked, k).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("M08 Publiekspagina noemt geen urenvoorspelling als uitkomst", () => {
    expect(src("app/methode/page.js")).toMatch(/voorspelt níet/);
  });
});
