// Tests voor de vernieuwde uitslag, de pdf en de e-mailverzending.
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { computeResult } from "../lib/dq72";
import { buildReport, rankedShortages } from "../lib/dq72/report";
import { renderReportPdf } from "../lib/report/pdf";
import { handleReportRequest, emailHash, MAX_PER_SCAN } from "../lib/report/send";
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

// Nagebootste Supabase: genoeg voor de verzendlogica.
function fakeSupabase({ scan, sends = [] } = {}) {
  const state = { sends: [...sends], deleted: [], updated: [] };
  const api = {
    state,
    from(table) {
      const q = { table, filters: {}, op: "select" };
      const chain = {
        select(_c, opts) { if (opts?.head) q.op = "count"; return chain; },
        eq(k, v) { q.filters[k] = v; if (q.op === "delete") { state.sends = state.sends.filter((s) => s.id !== v); state.deleted.push(v); return Promise.resolve({ error: null }); } if (q.op === "update") { state.updated.push(q.values); return Promise.resolve({ error: null }); } if (q.op === "count") return Promise.resolve({ count: state.sends.filter((s) => s.scan_id === v).length }); return chain; },
        maybeSingle() { return Promise.resolve({ data: scan && q.filters.result_token === scan.result_token ? scan : null, error: null }); },
        insert(row) { q.op = "insert"; q.row = row; return chain; },
        single() {
          if (state.sends.some((s) => s.scan_id === q.row.scan_id && s.email_hash === q.row.email_hash)) return Promise.resolve({ data: null, error: { code: "23505" } });
          const rec = { id: `send-${state.sends.length + 1}`, ...q.row }; state.sends.push(rec);
          return Promise.resolve({ data: { id: rec.id }, error: null });
        },
        update(values) { q.op = "update"; q.values = values; return chain; },
        delete() { q.op = "delete"; return chain; },
      };
      return chain;
    },
  };
  return api;
}

const TOKEN = "A".repeat(32);
function setup({ resendOk = true, ageHours = 1, facts = voorbeeldGezin(), sends } = {}) {
  const res = computeResult(facts);
  const scan = { id: "scan-1", result_token: TOKEN, score_confirmed: res.scoreConfirmed, model_version: res.modelVersion, assessed_at: new Date(Date.now() - ageHours * 3600e3).toISOString() };
  const supabase = fakeSupabase({ scan, sends });
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return { ok: resendOk, status: resendOk ? 200 : 500, json: async () => (resendOk ? { id: "re_123" } : { message: "x" }) }; };
  return { supabase, calls, fetchImpl, env: { RESEND_API_KEY: "test-key", REPORT_FROM_EMAIL: "Test <t@budgetnoodpakket.nl>" }, facts };
}

describe("E-mailverzending (Resend nagebootst)", () => {
  it("E01 Geldige aanvraag → één e-mail met pdf-bijlage en idempotency-sleutel", async () => {
    const s = setup();
    const out = await handleReportRequest({ email: "Test@Voorbeeld.nl ", token: TOKEN, facts: s.facts }, s);
    expect(out.status).toBe(200);
    expect(s.calls).toHaveLength(1);
    const c = s.calls[0];
    expect(c.url).toBe("https://api.resend.com/emails");
    expect(c.init.headers.Authorization).toBe("Bearer test-key");
    expect(c.init.headers["Idempotency-Key"]).toBe(`uitslag-${emailHash("scan-1", "test@voorbeeld.nl")}`);
    expect(c.body.to).toEqual(["test@voorbeeld.nl"]);
    const pdf = Buffer.from(c.body.attachments[0].content, "base64");
    expect((await pageInfo(pdf)).pages).toBe(1);
    expect(s.supabase.state.sends[0].email_hash).not.toContain("@"); // adres zelf niet opgeslagen
    expect(c.body.html).not.toMatch(/nieuwsbrief aanmelden|afmelden/i);
  });

  it("E02 Tweede aanvraag naar hetzelfde adres → geen tweede e-mail", async () => {
    const s = setup();
    await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: s.facts }, s);
    const out = await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: s.facts }, s);
    expect(out.status).toBe(409);
    expect(s.calls).toHaveLength(1);
  });

  it("E03 Maximaal drie adressen per scan", async () => {
    const s = setup();
    for (let i = 0; i < MAX_PER_SCAN; i++) expect((await handleReportRequest({ email: `p${i}@b.nl`, token: TOKEN, facts: s.facts }, s)).status).toBe(200);
    expect((await handleReportRequest({ email: "extra@b.nl", token: TOKEN, facts: s.facts }, s)).status).toBe(429);
  });

  it("E04 Resend faalt → nette foutmelding, claim vrijgegeven, opnieuw proberen kan", async () => {
    const s = setup({ resendOk: false });
    const out = await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: s.facts }, s);
    expect(out.status).toBe(502);
    expect(out.body.message).toMatch(/niet gelukt/);
    expect(JSON.stringify(out.body)).not.toMatch(/Resend 500|stack/);
    expect(s.supabase.state.sends).toHaveLength(0);
  });

  it("E05 Gemanipuleerde antwoorden (andere score dan opgeslagen) → geweigerd", async () => {
    const s = setup();
    const out = await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: volledigVoorbereid() }, s);
    expect(out.status).toBe(400);
    expect(s.calls).toHaveLength(0);
  });

  it("E06 Ongeldig adres, onbekende code, verlopen scan, honeypot en geen sleutel", async () => {
    const s = setup();
    expect((await handleReportRequest({ email: "geen-adres", token: TOKEN, facts: s.facts }, s)).status).toBe(400);
    expect((await handleReportRequest({ email: "a@b.nl", token: "B".repeat(32), facts: s.facts }, s)).status).toBe(404);
    const oud = setup({ ageHours: 25 });
    expect((await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: oud.facts }, oud)).status).toBe(410);
    const hp = await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: s.facts, website: "spam" }, s);
    expect(hp.status).toBe(200);
    expect((await handleReportRequest({ email: "a@b.nl", token: TOKEN, facts: s.facts }, { ...s, env: {} })).status).toBe(503);
    expect(s.calls).toHaveLength(0);
  });

  it("E07 Migratie 003 is alleen toevoegend en slaat geen e-mailadres op", () => {
    const sql = readFileSync(join(root, "supabase", "migrations", "003_report_sends.sql"), "utf8");
    expect(sql).not.toMatch(/drop |delete from|truncate |alter table public\.scans/i);
    expect(sql).toMatch(/unique \(scan_id, email_hash\)/);
    expect(sql).not.toMatch(/\bemail text/);
    expect(sql).toMatch(/grant select, insert, update, delete on public\.report_sends to service_role/);
    expect(sql).not.toMatch(/to (anon|authenticated)/);
  });
});
