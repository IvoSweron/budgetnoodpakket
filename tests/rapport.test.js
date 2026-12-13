// Tests voor de vernieuwde uitslag, de pdf en de e-mailverzending.
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { computeResult } from "../lib/dq72";
import { buildReport, rankedShortages } from "../lib/dq72/report";
import { renderReportPdf } from "../lib/report/pdf";
import { volledigVoorbereid, voorbeeldGezin, rng, willekeurigHuishouden } from "./helpers";

const root = join(__dirname, "..");

// Slechtst denkbaar huishouden: alle kritieke signalen tegelijk.
function alleKritiek() {
  const f = voorbeeldGezin();
  f.household = { adults: 2, kids0_2: 1, kids3_12: 3, pets: 2, phones: 2, cooking: "gas" };
  f.dependencies = { dailyMedication: true, poweredDevice: true };
  f.drinkwater = { liters: 0, unsafeSourcePlanned: true };
  f.voedsel = { daysCold: 0, daysCook: 0, babyFoodDays: 0, petSupplyDays: 0, specialDietCovered: false };
  f.kookvoorziening = { status: "onveilig" };
  f.warmte = { level: 0, unsafeMethod: true };
  f.medisch = { medicationDays: 0, deviceBackup: "geen" };
  return f;
}

async function pageInfo(bytes) {
  const doc = await PDFDocument.load(bytes);
  const p = doc.getPage(0);
  return { pages: doc.getPageCount(), w: Math.round(p.getWidth()), h: Math.round(p.getHeight()) };
}

describe("Uitslag en rapport", () => {
  it("R01 Zes categorieën met dezelfde scores als de berekening", () => {
    const res = computeResult(voorbeeldGezin());
    const r = buildReport(res);
    expect(r.categories).toHaveLength(6);
    expect(r.score).toBe(res.scoreConfirmed);
    for (const c of r.categories) expect(Object.values(res.categories).find((x) => x.label === c.label).scoreConfirmed).toBe(c.score);
  });

  it("R02 Tekorten op ernst: kritiek eerst, maximaal drie, advies alleen bij het eerste", () => {
    const s = rankedShortages(computeResult(alleKritiek()), 3);
    expect(s).toHaveLength(3);
    expect(s.every((x) => x.critical)).toBe(true);
    expect(s[0].advice).toBeTruthy();
    expect(s[1].advice).toBeNull();
    expect(s[2].advice).toBeNull();
    const g = rankedShortages(computeResult(voorbeeldGezin()), 3);
    expect(g[0].item).toBe("drinkwater"); // kritiek: 12 van 36 liter
    expect(g[0].critical).toBe(true);
  });

  it("R03 Geen verzonnen tekorten: volledig voorbereid → nul tekorten", () => {
    expect(rankedShortages(computeResult(volledigVoorbereid()), 3)).toHaveLength(0);
    const f = volledigVoorbereid(); f.sleutels = { present: false };
    const one = rankedShortages(computeResult(f), 3);
    expect(one).toHaveLength(1);
    expect(one[0].advice).toBeTruthy();
  });

  it("R04 Landelijke noodinformatie: 112, 0900-8844, 1400, NL-Alert, Denk vooruit", () => {
    const r = buildReport(computeResult(voorbeeldGezin()));
    expect(r.national.map((n) => n.label)).toEqual(["112", "0900-8844", "1400", "NL-Alert", "Denk vooruit"]);
  });

  it("R05 Pdf is precies één A4, ook in het slechtste geval (alle kritieke signalen)", async () => {
    for (const facts of [alleKritiek(), voorbeeldGezin(), volledigVoorbereid()]) {
      const bytes = await renderReportPdf(buildReport(computeResult(facts), { assessedAt: "2026-12-12T12:00:00Z" }));
      expect(await pageInfo(bytes)).toEqual({ pages: 1, w: 595, h: 842 });
    }
    mkdirSync(join(root, "tests", "uitvoer"), { recursive: true });
    writeFileSync(join(root, "tests", "uitvoer", "voorbeeld-slechtst.pdf"), await renderReportPdf(buildReport(computeResult(alleKritiek()), { assessedAt: "2026-12-12T12:00:00Z" })));
    writeFileSync(join(root, "tests", "uitvoer", "voorbeeld-gezin.pdf"), await renderReportPdf(buildReport(computeResult(voorbeeldGezin()), { assessedAt: "2026-12-12T12:00:00Z" })));
  });

  it("R06 Pdf past op één A4 voor 500 willekeurige huishoudens", async () => {
    const r = rng(2026);
    for (let i = 0; i < 500; i++) {
      const bytes = await renderReportPdf(buildReport(computeResult(willekeurigHuishouden(r))));
      expect((await pageInfo(bytes)).pages).toBe(1);
    }
  }, 60000);

  it("R07 Uitslagpagina bevat geen tips-inschrijving, printknop, postcode of noodkaart", () => {
    const src = readFileSync(join(root, "components", "ResultView.js"), "utf8");
    expect(src).not.toMatch(/window\.print|\/api\/lead|postcode|noodkaart|LocalInfo|FREE_TIPS|Stuur mij tips/i);
    expect(src).toContain("Ontvang jouw gratis uitslag als PDF");
  });

  it("R08 Delen bevat alleen de link naar de scan, geen score", () => {
    const src = readFileSync(join(root, "components", "ResultView.js"), "utf8");
    const share = src.slice(src.indexOf("function Share"));
    expect(share).toContain("https://budgetnoodpakket.nl/scan");
    expect(share).not.toMatch(/\$\{score\}|token|\/uitslag\//);
  });
});

// De e-mailtests staan sinds v1.1 in tests/privacy-v11.test.js (Resend en AhaSend).
