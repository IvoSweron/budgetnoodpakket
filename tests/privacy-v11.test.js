// Privacy- en beveiligingstests voor DQ-72 v1.1 (T01–T20).
// Gebruikt alleen verzonnen testgegevens; geen echte persoonsgegevens.
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { PDFDocument } from "pdf-lib";
import { PGlite } from "@electric-sql/pglite";
import { computeResult, getModel } from "../lib/dq72";
import { splitFacts } from "../lib/dq72/split";
import { localMedicalCheck } from "../lib/dq72/local-medical";
import { buildReport, PDF_MEDICAL_NOTE } from "../lib/dq72/report";
import { renderReportPdf } from "../lib/report/pdf";
import { answersToFacts, nextStep } from "../lib/dq72/flow";
import { validateFacts, readJsonBody, MAX_BODY_BYTES } from "../lib/validate";
import { handleScanRequest } from "../lib/scanHandler";
import { handleReportRequest, emailHash, emailSubject, emailHtml, emailText, MAX_PER_SCAN } from "../lib/report/send";
import { PDF_FILENAME } from "../lib/report/providers";
import { pseudonym, clientIp } from "../lib/pseudonym";
import { hit, RETENTION_MS } from "../lib/ratelimit";
import { buildScanRecord, newResultToken, TOKEN_RE, publicResult } from "../lib/scanStore";
import { volledigVoorbereid, voorbeeldGezin, rng, willekeurigHuishouden } from "./helpers";
import { fakeSupabase } from "./fakeSupabase";

const root = join(__dirname, "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const V11 = "DQ-72 v1.1";
const SECRET = "test-geheim-niet-echt";
const MEDICAL_WORDS = /medisch|medicijn|hulpmiddel|allergie|dieet|bijzondere voeding|specialDiet|"dependencies":\{|dailyMedication|poweredDevice|deviceBackup|medicationDays/i;
// Let op: "dependencies": [] is een technisch veld van de audit-trail (afhankelijkheden
// tussen onderdelen, zoals kookvoorziening); alleen het object met medische
// afhankelijkheden ("dependencies": {...}) is medisch.

// Volledig huishouden mét medische en dieetantwoorden (verzonnen).
function metMedisch({ medicationDays = 3, deviceBackup = "bevestigd", diet = true, dietCovered = true } = {}) {
  const f = volledigVoorbereid({ adults: 2, phones: 2, cooking: "gas" });
  f.household.specialDiet = diet;
  f.dependencies = { dailyMedication: true, poweredDevice: true };
  f.medisch = { medicationDays, deviceBackup };
  f.voedsel = { ...f.voedsel, specialDietCovered: dietCovered };
  f.drinkwater = { liters: 18 };
  f.telefoon = { charges: 6, charged: true };
  f.contant = { amount: 140 };
  return f;
}

// Willekeurige route door de echte vragen (zoals een bezoeker).
function randomAnswers(r) {
  const a = {};
  for (let guard = 0; guard < 80; guard++) {
    const cur = nextStep(a);
    if (!cur) break;
    let v;
    if (cur.step.type === "household") v = { adults: 1 + Math.floor(r() * 3), kids0_2: r() < 0.2 ? 1 : 0, kids3_12: Math.floor(r() * 3), kids13: Math.floor(r() * 2) };
    else if (cur.step.type === "number") v = r() < 0.2 ? null : Math.floor(r() * 80);
    else v = cur.options[Math.floor(r() * cur.options.length)].value;
    a[cur.step.id] = v;
  }
  return a;
}

function pdfText(bytes) {
  const which = spawnSync("which", ["pdftotext"]);
  if (which.status !== 0) return null;
  const dir = mkdtempSync(join(tmpdir(), "pdf-"));
  const f = join(dir, "r.pdf");
  writeFileSync(f, bytes);
  const out = spawnSync("pdftotext", ["-layout", f, "-"]);
  return out.stdout.toString("utf8");
}

const reqOf = (body, headers = {}) =>
  new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

// Opzet voor de verzendtests: een opgeslagen v1.1-scan in een nagebootste database.
async function setupScan({ facts = voorbeeldGezin(), env: extraEnv = {}, ip = "198.51.100.7" } = {}) {
  const supabase = fakeSupabase();
  const env = { PSEUDONYM_SECRET: SECRET, RESEND_API_KEY: "re_test", REPORT_FROM_EMAIL: "Budget Noodpakket <info@budgetnoodpakket.nl>", ...extraEnv };
  const { serverFacts } = splitFacts(facts);
  const scan = await handleScanRequest({ modelVersion: V11, facts: serverFacts }, { supabase, env, ip });
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    if (url.startsWith("https://api.ahasend.com")) {
      const status = extraEnv.__ahaStatus || "queued";
      return { status: 202, ok: true, json: async () => ({ object: "list", data: [{ object: "message", id: status === "error" ? null : "<m1@budgetnoodpakket.nl>", status, error: status === "error" ? "rejected" : null }] }) };
    }
    return { status: 200, ok: true, json: async () => ({ id: "re_123" }) };
  };
  return { supabase, env, token: scan.body.token, serverFacts, calls, fetchImpl, ip };
}
const ask = (s, email, extra = {}) =>
  handleReportRequest({ modelVersion: V11, token: s.token, facts: s.serverFacts, email, ...extra }, { supabase: s.supabase, env: s.env, fetchImpl: s.fetchImpl, ip: s.ip, ...extra.__opts });

describe("Privacy en beveiliging v1.1", () => {
  it("T01 Scan zonder medische afhankelijkheid → v1.1-score gelijk aan v1.0 voor 2000 huishoudens", () => {
    const r = rng(11);
    for (let i = 0; i < 2000; i++) {
      const f = willekeurigHuishouden(r);
      delete f.dependencies; delete f.medisch;
      if (f.household) delete f.household.specialDiet;
      if (f.voedsel) delete f.voedsel.specialDietCovered;
      const a = computeResult(f, "1.0"), b = computeResult(f, "1.1");
      expect(b.scoreConfirmed).toBe(a.scoreConfirmed);
      expect(b.scorePossible).toBe(a.scorePossible);
    }
  });

  it("T02 Scan met medische afhankelijkheid → serverdeel bevat niets medisch, score gelijk met of zonder lokale velden", () => {
    const full = metMedisch();
    const { serverFacts, localFacts } = splitFacts(full);
    expect(JSON.stringify(serverFacts)).not.toMatch(MEDICAL_WORDS);
    expect(localFacts.dependencies).toEqual({ dailyMedication: true, poweredDevice: true });
    expect(JSON.stringify(computeResult(full))).toBe(JSON.stringify(computeResult(serverFacts)));
    expect(JSON.stringify(computeResult(serverFacts))).not.toMatch(/medisch|medicijn|hulpmiddel/i);
    expect(localMedicalCheck(full).applicable).toBe(true);
  });

  it("T03 Kritiek medisch tekort → alleen lokaal KRITIEK zichtbaar; score en server weten van niets", () => {
    const full = metMedisch({ medicationDays: 0, deviceBackup: "geen" });
    const local = localMedicalCheck(full);
    expect(local.criticalCount).toBe(2);
    expect(local.points[0].level).toBe("KRITIEK");
    const res = computeResult(splitFacts(full).serverFacts);
    expect(res.criticalCount).toBe(0);
    expect(res.scoreConfirmed).toBeGreaterThanOrEqual(80);
    const view = read("components/ResultView.js");
    expect(view).toMatch(/medical\?\.criticalCount > 0[\s\S]*kritiek medisch aandachtspunt/);
    expect(view).toContain("Deze informatie wordt uitsluitend op jouw apparaat verwerkt en niet opgeslagen of per e-mail verstuurd.");
    expect(view).toContain("Medische omstandigheden zijn niet meegenomen in de algemene score.");
  });

  it("T04 Dieet- en allergiegegevens → alleen lokaal; server weigert ze; lokale check toont aandachtspunt", () => {
    const full = metMedisch({ dietCovered: false });
    const { serverFacts } = splitFacts(full);
    expect(serverFacts.household.specialDiet).toBeUndefined();
    expect(serverFacts.voedsel.specialDietCovered).toBeUndefined();
    expect(validateFacts({ ...serverFacts, household: { ...serverFacts.household, specialDiet: true } }).reason).toBe("medisch_niet_toegestaan");
    expect(validateFacts({ ...serverFacts, voedsel: { ...serverFacts.voedsel, specialDietCovered: false } }).reason).toBe("medisch_niet_toegestaan");
    expect(localMedicalCheck(full).points.some((p) => /bijzondere voeding/.test(p.message))).toBe(true);
  });

  it("T05 Algemene scoreberekening v1.1 → gewichten tellen op tot 1, score 0–100, reproduceerbaar, n.v.t. neutraal", () => {
    const m = getModel("1.1");
    expect(m.modelVersion).toBe(V11);
    expect(Object.values(m.categories).reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1, 10);
    for (const cat of Object.keys(m.categories)) {
      expect(Object.values(m.items).filter((i) => i.category === cat).reduce((s, i) => s + i.weight, 0)).toBeCloseTo(1, 10);
    }
    expect(m.items.medisch).toBeUndefined();
    const r = rng(5);
    for (let i = 0; i < 2000; i++) {
      const f = splitFacts(willekeurigHuishouden(r)).serverFacts;
      const a = computeResult(f), b = computeResult(structuredClone(f));
      expect(a.scoreConfirmed).toBeGreaterThanOrEqual(0);
      expect(a.scorePossible).toBeLessThanOrEqual(100);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
    const noPhone = volledigVoorbereid({ adults: 1, phones: 0, cooking: "gas" });
    expect(computeResult(noPhone).scoreConfirmed).toBe(100);
  });

  it("T06 Categoriescores → Gezondheid en hygiëne = EHBO 50% + hygiëne 50%", () => {
    const f = volledigVoorbereid();
    f.hygiene = { level: 0 };
    const r = computeResult(f);
    expect(r.categories.gezondheid.scoreConfirmed).toBe(50);
    for (const [k, c] of Object.entries(computeResult(volledigVoorbereid()).categories)) expect(c.scoreConfirmed, k).toBe(100);
  });

  it("T07 PDF-generatie → precies één A4 voor slechtste geval en 300 willekeurige huishoudens", async () => {
    const worst = splitFacts(metMedisch({ medicationDays: 0, deviceBackup: "geen" })).serverFacts;
    worst.drinkwater = { liters: 0, unsafeSourcePlanned: true };
    worst.voedsel = { daysCold: 0, daysCook: 0, babyFoodDays: 0, petSupplyDays: 0 };
    worst.household = { ...worst.household, kids0_2: 1, pets: 2 };
    worst.warmte = { level: 0, unsafeMethod: true };
    worst.kookvoorziening = { status: "onveilig" };
    const r = rng(7);
    const sets = [worst, ...Array.from({ length: 300 }, () => splitFacts(willekeurigHuishouden(r)).serverFacts)];
    for (const f of sets) {
      const doc = await PDFDocument.load(await renderReportPdf(buildReport(computeResult(f), { assessedAt: "2026-12-13T09:00:00Z" })));
      expect(doc.getPageCount()).toBe(1);
      expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
      expect(Math.round(doc.getPage(0).getHeight())).toBe(842);
    }
  }, 60000);

  it("T08 PDF zonder medische informatie → alleen de vaste privacyzin; e-mail, onderwerp, bestandsnaam en metadata schoon", async () => {
    const full = metMedisch({ medicationDays: 0, deviceBackup: "geen", dietCovered: false });
    const report = buildReport(computeResult(splitFacts(full).serverFacts), { assessedAt: "2026-12-13T09:00:00Z" });
    expect(JSON.stringify(report)).not.toMatch(MEDICAL_WORDS);
    const bytes = await renderReportPdf(report);
    const doc = await PDFDocument.load(bytes);
    expect(`${doc.getTitle()} ${doc.getSubject() || ""} ${doc.getKeywords() || ""}`).not.toMatch(MEDICAL_WORDS);
    const text = pdfText(bytes);
    if (text !== null) {
      const flat = text.replace(/\s+/g, " ");
      expect(flat).toContain("Jouw belangrijkste niet-medische tekorten");
      expect(flat).toContain(PDF_MEDICAL_NOTE.replace(/\s+/g, " "));
      expect(flat.replace(PDF_MEDICAL_NOTE, "").replaceAll("niet-medische", "")).not.toMatch(MEDICAL_WORDS);
    }
    for (const s of [emailSubject(report), emailHtml(report), emailText(report), PDF_FILENAME]) expect(s).not.toMatch(MEDICAL_WORDS);
  });

  it("T09 E-mail via AhaSend → API v2, Bearer-sleutel, idempotency, pdf als base64-bijlage, afzender info@", async () => {
    const s = await setupScan({ env: { EMAIL_PROVIDER: "ahasend", AHASEND_API_KEY: "aha_test", AHASEND_ACCOUNT_ID: "acc-123" } });
    const out = await ask(s, "test@voorbeeld.invalid");
    expect(out.status).toBe(200);
    expect(s.calls).toHaveLength(1);
    const c = s.calls[0];
    expect(c.url).toBe("https://api.ahasend.com/v2/accounts/acc-123/messages");
    expect(c.init.headers.Authorization).toBe("Bearer aha_test");
    expect(c.init.headers["Idempotency-Key"]).toMatch(/^uitslag-[0-9a-f]{64}$/);
    expect(c.body.from).toEqual({ name: "Budget Noodpakket", email: "info@budgetnoodpakket.nl" });
    expect(c.body.recipients).toEqual([{ email: "test@voorbeeld.invalid" }]);
    expect(c.body.sandbox).toBeUndefined();
    const att = c.body.attachments[0];
    expect(att).toMatchObject({ file_name: PDF_FILENAME, content_type: "application/pdf", base64: true });
    expect((await PDFDocument.load(Buffer.from(att.data, "base64"))).getPageCount()).toBe(1);
    expect(s.supabase.tables.report_sends[0].provider_id).toBe("<m1@budgetnoodpakket.nl>");
    expect(JSON.stringify(c.body)).not.toMatch(/dependencies|medicationDays|specialDiet/);
  });

  it("T10 AhaSend sandbox → sandbox: true; geweigerd bericht → nette fout en claim vrijgegeven", async () => {
    const s = await setupScan({ env: { EMAIL_PROVIDER: "ahasend", AHASEND_API_KEY: "aha_test", AHASEND_ACCOUNT_ID: "acc-123", AHASEND_SANDBOX: "true" } });
    expect((await ask(s, "a@voorbeeld.invalid")).status).toBe(200);
    expect(s.calls[0].body.sandbox).toBe(true);
    const bad = await setupScan({ env: { EMAIL_PROVIDER: "ahasend", AHASEND_API_KEY: "aha_test", AHASEND_ACCOUNT_ID: "acc-123", __ahaStatus: "error" } });
    const out = await ask(bad, "a@voorbeeld.invalid");
    expect(out.status).toBe(502);
    expect(JSON.stringify(out.body)).not.toMatch(/AhaSend|rejected|a@voorbeeld/);
    expect(bad.supabase.tables.report_sends).toHaveLength(0);
  });

  it("T11 Ongeldige API-invoer → geweigerd: kapotte JSON, te groot (8 KB), verkeerde typen, verouderde modelversie", async () => {
    const { POST } = await import("../app/api/scan/route.js");
    expect((await POST(reqOf("{kapot"))).status).toBe(400);
    expect((await POST(reqOf(JSON.stringify({ modelVersion: V11, facts: { household: { adults: 1 } }, x: "a".repeat(MAX_BODY_BYTES) })))).status).toBe(413);
    expect((await POST(reqOf([1, 2]))).status).toBe(400);
    for (const facts of [
      { household: { adults: 0 } },
      { household: { adults: 1 }, drinkwater: { liters: -1 } },
      { household: { adults: 1 }, verlichting: { level: 0.3 } },
      { household: { adults: 1, cooking: "hout" } },
      { household: { adults: "1" } },
      { household: { adults: 1 }, contant: { amount: 1e9 } },
      { drinkwater: { liters: 3 } },
    ]) {
      expect((await POST(reqOf({ modelVersion: V11, facts }))).status, JSON.stringify(facts)).toBe(400);
    }
    expect((await POST(reqOf({ modelVersion: "DQ-72 v1.0", facts: { household: { adults: 1 } } }))).status).toBe(400);
    expect((await POST(reqOf({ facts: { household: { adults: 1 } } }))).status).toBe(400);
    const ok = await POST(reqOf({ modelVersion: V11, facts: splitFacts(voorbeeldGezin()).serverFacts }));
    expect(ok.status).toBe(200);
  });

  it("T12 Oude v0.1-verzoeken → geweigerd en niets opgeslagen; /api/lead bestaat niet meer", async () => {
    const supabase = fakeSupabase();
    const out = await handleScanRequest({ profile: { p2: "geen" }, answers: { q12: 0 }, result: { total: 10 } }, { supabase, env: { PSEUDONYM_SECRET: SECRET } });
    expect(out.status).toBe(400);
    expect(supabase.tables.scans).toHaveLength(0);
    expect(existsSync(join(root, "app/api/lead/route.js"))).toBe(false);
    expect(read("app/api/scan/route.js")).not.toMatch(/handleLegacy|profile|answers/);
  });

  it("T13 Onbekende JSON-velden → geweigerd op elk niveau, ook medische velden", () => {
    const base = splitFacts(voorbeeldGezin()).serverFacts;
    expect(validateFacts({ ...base, extra: {} }).reason).toBe("onbekend_veld");
    expect(validateFacts({ ...base, drinkwater: { liters: 3, kleur: "blauw" } }).reason).toBe("onbekend_veld");
    expect(validateFacts({ ...base, dependencies: { dailyMedication: false } }).reason).toBe("medisch_niet_toegestaan");
    expect(validateFacts({ ...base, medisch: {} }).reason).toBe("medisch_niet_toegestaan");
    expect(validateFacts({ ...base, drinkwater: [] }).reason).toBe("ongeldige_structuur");
    expect(validateFacts({ ...base, ["__proto__"]: { x: 1 } }).reason).toBe("onbekend_veld"); // geen prototype-truc mogelijk
    expect(validateFacts(JSON.parse(`{"household":{"adults":1},"__proto__":{"x":1}}`)).reason).toBe("onbekend_veld");
  });

  it("T14 Rate limiting → 31e scan per IP per uur en 6e pdf-aanvraag geweigerd; ander IP en daglimiet werken", async () => {
    const supabase = fakeSupabase();
    const env = { PSEUDONYM_SECRET: SECRET };
    const facts = splitFacts(volledigVoorbereid()).serverFacts;
    for (let i = 0; i < 30; i++) expect((await handleScanRequest({ modelVersion: V11, facts }, { supabase, env, ip: "203.0.113.1" })).status).toBe(200);
    const blocked = await handleScanRequest({ modelVersion: V11, facts }, { supabase, env, ip: "203.0.113.1" });
    expect(blocked.status).toBe(429);
    expect(blocked.body.result.scoreConfirmed).toBe(100); // uitslag blijft zichtbaar
    expect(supabase.tables.scans).toHaveLength(30);
    expect((await handleScanRequest({ modelVersion: V11, facts }, { supabase, env, ip: "203.0.113.2" })).status).toBe(200);

    const s = await setupScan();
    for (let i = 0; i < 3; i++) expect((await ask(s, `p${i}@voorbeeld.invalid`)).status).toBe(200);
    expect((await ask(s, "p3@voorbeeld.invalid")).body.reason).toBe("te_vaak"); // max 3 adressen per scan (telt mee als aanvraag)
    const s2 = { ...(await setupScan()), supabase: s.supabase };
    s2.token = (await handleScanRequest({ modelVersion: V11, facts: s2.serverFacts }, { supabase: s.supabase, env: s.env, ip: "10.0.0.9" })).body.token;
    expect((await ask(s2, "q@voorbeeld.invalid")).status).toBe(200); // 5e aanvraag vanaf dit IP
    expect((await ask(s2, "r@voorbeeld.invalid")).body.reason).toBe("te_vaak_ip"); // 6e

    const d = await setupScan({ env: { REPORT_DAILY_LIMIT: "2", RATE_LIMIT_REPORTS_PER_HOUR: "100" } });
    expect((await ask(d, "a@voorbeeld.invalid")).status).toBe(200);
    expect((await ask(d, "b@voorbeeld.invalid")).status).toBe(200);
    expect((await ask(d, "c@voorbeeld.invalid")).body.reason).toBe("daglimiet");
  });

  it("T15 Dubbele verzending → zelfde adres twee keer: één e-mail, tweede keer 'al verstuurd'", async () => {
    const s = await setupScan();
    expect((await ask(s, "Test@Voorbeeld.invalid ")).status).toBe(200);
    const again = await ask(s, "test@voorbeeld.invalid");
    expect(again.status).toBe(409);
    expect(again.body.reason).toBe("al_verstuurd");
    expect(s.calls).toHaveLength(1);
  });

  it("T16 HMAC-pseudonimisering → geen IP of e-mailadres opgeslagen; sleutel nodig; andere sleutel geeft andere waarde", async () => {
    const s = await setupScan({ ip: "192.0.2.55" });
    await ask(s, "persoon@voorbeeld.invalid");
    const dump = JSON.stringify(s.supabase.tables);
    expect(dump).not.toContain("192.0.2.55");
    expect(dump).not.toContain("persoon@voorbeeld.invalid");
    const h = s.supabase.tables.report_sends[0].email_hash;
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    const scanId = s.supabase.tables.scans[0].id;
    expect(h).toBe(emailHash(SECRET, scanId, "persoon@voorbeeld.invalid"));
    expect(emailHash("andere-sleutel", scanId, "persoon@voorbeeld.invalid")).not.toBe(h);
    expect(s.supabase.tables.rate_events.every((e) => e.key_hash === pseudonym(SECRET, "ip", "192.0.2.55"))).toBe(true);
    expect(() => pseudonym("", "ip", "x")).toThrow();
    expect(clientIp(new Headers({ "x-nf-client-connection-ip": "192.0.2.1", "x-forwarded-for": "10.1.1.1" }))).toBe("192.0.2.1");
    const zonder = await setupScan({ env: { PSEUDONYM_SECRET: "" } });
    expect((await ask(zonder, "a@voorbeeld.invalid")).status).toBe(503);
  });

  it("T17 Automatische verwijdering na 24 uur → oude gebeurtenissen weg (app én databasetaak), recente blijven", async () => {
    const now = Date.parse("2026-12-13T12:00:00Z");
    const supabase = fakeSupabase({ rate_events: [
      { id: 1, bucket: "scan", key_hash: "a".repeat(64), created_at: new Date(now - RETENTION_MS - 60000).toISOString() },
      { id: 2, bucket: "scan", key_hash: "b".repeat(64), created_at: new Date(now - 3600000).toISOString() },
    ] });
    await hit(supabase, { bucket: "scan", keyHash: "c".repeat(64), limit: 30, now });
    const ids = supabase.tables.rate_events.map((e) => e.id);
    expect(ids).not.toContain(1);
    expect(ids).toContain(2);

    // De databasetaak (migratie 005) op een echte PostgreSQL-database.
    const db = new PGlite();
    await db.exec("create role service_role; create role anon; create role authenticated;");
    await db.exec(read("supabase/schema.sql"));
    await db.exec(read("supabase/migrations/002_dq72_v1.sql"));
    await db.exec(read("supabase/migrations/003_report_sends.sql"));
    await db.exec(read("supabase/migrations/004_rate_events.sql"));
    await db.exec(read("supabase/migrations/004_rate_events.sql")); // herhaalbaar
    await db.query(`insert into public.rate_events (bucket, key_hash, created_at) values ('scan', $1, now() - interval '25 hours'), ('report', $2, now() - interval '1 hour')`, ["d".repeat(64), "e".repeat(64)]);
    const job = /\$\$(delete from public\.rate_events[^$]+)\$\$/.exec(read("supabase/migrations/005_rate_events_cleanup_job.sql"))[1];
    await db.exec(job);
    const left = (await db.query(`select bucket from public.rate_events`)).rows.map((r) => r.bucket);
    expect(left).toEqual(["report"]);
    await expect(db.query(`insert into public.rate_events (bucket, key_hash) values ('scan', '127.0.0.1')`)).rejects.toThrow();
    const grants = (await db.query(`select grantee from information_schema.role_table_grants where table_name = 'rate_events'`)).rows.map((r) => r.grantee);
    expect(grants).toContain("service_role");
    expect(grants).not.toContain("anon");
  });

  it("T18 Toegang via privéresultaatcodes → 192 bits willekeur, geen medische velden of e-mail in de opgeslagen of gedeelde uitslag", async () => {
    const tokens = new Set(Array.from({ length: 2000 }, () => newResultToken()));
    expect(tokens.size).toBe(2000);
    for (const t of tokens) expect(t).toMatch(TOKEN_RE);
    const full = metMedisch({ medicationDays: 0 });
    const res = computeResult(splitFacts(full).serverFacts);
    const rec = buildScanRecord(full, res); // zelfs als per ongeluk alles wordt meegegeven
    expect(JSON.stringify(rec)).not.toMatch(MEDICAL_WORDS);
    const pub = publicResult(rec);
    expect(pub).not.toHaveProperty("email");
    expect(pub).not.toHaveProperty("id");
    const { GET } = await import("../app/api/result/[token]/route.js");
    expect((await GET(new Request("http://localhost/x"), { params: Promise.resolve({ token: "kort" }) })).status).toBe(404);
  });

  it("T20 Bestaande scanfunctionaliteit → 1000 echte vragenroutes: geldig, opgeslagen, zelfde score via privélink, niets medisch verstuurd", async () => {
    const r = rng(2026);
    const supabase = fakeSupabase();
    for (let i = 0; i < 1000; i++) {
      const full = answersToFacts(randomAnswers(r));
      const { serverFacts } = splitFacts(full);
      const body = { modelVersion: V11, facts: serverFacts };
      expect(JSON.stringify(body)).not.toMatch(MEDICAL_WORDS);
      const v = validateFacts(serverFacts);
      expect(v.ok, JSON.stringify(v)).toBe(true);
      const out = await handleScanRequest(body, { supabase, env: { PSEUDONYM_SECRET: SECRET, RATE_LIMIT_SCANS_PER_HOUR: "100000" }, ip: `10.0.${i % 250}.1` });
      expect(out.status).toBe(200);
      const row = supabase.tables.scans.find((x) => x.result_token === out.body.token);
      expect(publicResult(row).scoreConfirmed).toBe(computeResult(full).scoreConfirmed);
    }
    expect(JSON.stringify(supabase.tables)).not.toMatch(MEDICAL_WORDS);
  }, 120000);

  it("T21 Browsercode verstuurt alleen servergegevens → scanpagina en pdf-formulier sturen geen lokale velden; geen browseropslag", () => {
    const scan = read("app/scan/page.js");
    expect(scan).toMatch(/JSON\.stringify\(\{ modelVersion: getModel\(\)\.modelVersion, facts: serverFacts \}\)/);
    expect(scan).toMatch(/facts: serverFacts, medical/);
    const code = (f) => read(f).replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const f of ["app/scan/page.js", "components/ResultView.js", "lib/dq72/local-medical.js"]) {
      expect(code(f)).not.toMatch(/localStorage|sessionStorage|document\.cookie|indexedDB/);
    }
    expect(read("components/ResultView.js")).toMatch(/JSON\.stringify\(\{ modelVersion, email, token, facts, website \}\)/);
  });

  it("T22 Migraties 003–005 → alleen toevoegend; geen IP- of e-mailkolom; alleen service_role krijgt rechten", () => {
    for (const f of ["003_report_sends.sql", "004_rate_events.sql", "005_rate_events_cleanup_job.sql"]) {
      const sql = read(`supabase/migrations/${f}`);
      expect(sql, f).not.toMatch(/drop table|truncate|alter table public\.scans|delete from public\.(scans|leads|report_sends)/i);
      expect(sql, f).not.toMatch(/\b(ip|ip_address|email) (text|inet)/i);
      expect(sql, f).not.toMatch(/to (anon|authenticated)/);
    }
  });

  it("T23 Logging → geen foutobjecten, e-mailadressen of antwoorden in serverlogs", () => {
    for (const f of ["lib/scanHandler.js", "lib/report/send.js", "lib/ratelimit.js", "app/api/result/[token]/route.js", "app/uitslag/[token]/page.js"]) {
      const src = read(f);
      for (const line of src.split("\n").filter((l) => /console\.(error|log|warn)/.test(l))) {
        expect(line, f).not.toMatch(/console\.\w+\((e|error|err|body|facts|email|ip)\)/);
        expect(line, f).not.toMatch(/\bemail\b(?!:)|facts|body\b/);
      }
    }
  });
});
