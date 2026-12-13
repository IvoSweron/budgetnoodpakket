// Migratietests op een echte PostgreSQL-database (PGlite, in het geheugen).
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { computeResult } from "../lib/dq72";
import { buildScanRecord, newResultToken, TOKEN_RE, publicResult } from "../lib/scanStore";
import { voorbeeldGezin, volledigVoorbereid } from "./helpers";

const root = join(__dirname, "..");
const schema001 = readFileSync(join(root, "supabase/schema.sql"), "utf8");
const migration002 = readFileSync(join(root, "supabase/migrations/002_dq72_v1.sql"), "utf8");

async function insertRecord(db, record) {
  const cols = Object.keys(record);
  const vals = cols.map((c) => (record[c] !== null && typeof record[c] === "object" ? JSON.stringify(record[c]) : record[c]));
  await db.query(`insert into public.scans (${cols.join(",")}) values (${cols.map((_, i) => `$${i + 1}`).join(",")})`, vals);
}

describe("Database", () => {
  let db;
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(schema001);
    // Een bestaande scan uit versie 0.1 en een e-mailadres
    await db.query(`insert into public.scans (profile, answers, total_score, hours, risk_level, weakest_category, category_scores)
                    values ('{"p2":"geen"}', '{"q1":2}', 42.6, 31, 'basis', 'water', '{"water":50}')`);
    await db.query(`insert into public.leads (email, consent) values ('test@example.nl', true)`);
  });

  it("D01 Migratie 002 draait zonder fouten → alle nieuwe kolommen en tabellen bestaan", async () => {
    await db.exec(migration002);
    const cols = (await db.query(`select column_name from information_schema.columns where table_name = 'scans'`)).rows.map((r) => r.column_name);
    for (const c of ["model_version", "facts", "audit", "score_confirmed", "score_possible", "completeness", "critical_flags", "uncertainties", "result_token", "assessed_at"]) {
      expect(cols).toContain(c);
    }
    const tables = (await db.query(`select table_name from information_schema.tables where table_schema = 'public'`)).rows.map((r) => r.table_name);
    expect(tables).toEqual(expect.arrayContaining(["scans", "leads", "scan_history", "prices"]));
  });

  it("D02 Bestaande gegevens blijven behouden → oude scan krijgt 'v0.1', e-mail ongewijzigd", async () => {
    const old = (await db.query(`select total_score, hours, model_version, assessed_at from public.scans where profile is not null`)).rows[0];
    expect(Number(old.total_score)).toBe(42.6);
    expect(old.hours).toBe(31);
    expect(old.model_version).toBe("v0.1");
    expect(old.assessed_at).not.toBeNull();
    const lead = (await db.query(`select email from public.leads`)).rows[0];
    expect(lead.email).toBe("test@example.nl");
  });

  it("D03 Migratie is veilig om opnieuw uit te voeren → geen fouten, geen dubbele gegevens", async () => {
    await db.exec(migration002);
    const n = (await db.query(`select count(*)::int as n from public.scans`)).rows[0].n;
    expect(n).toBe(1);
  });

  it("D04 Oude scan (v0.1) blijft opslaan na de migratie → rij zonder modelversie (= v0.1)", async () => {
    await db.query(`insert into public.scans (profile, answers, total_score, hours) values ('{}', '{}', 50, 36)`);
    const row = (await db.query(`select model_version from public.scans where hours = 36`)).rows[0];
    expect(row.model_version).toBeNull();
  });

  it("D05 Nieuwe DQ-72-scan opslaan en via privélink terugvinden → zelfde score", async () => {
    const facts = voorbeeldGezin();
    const result = computeResult(facts);
    const record = buildScanRecord(facts, result);
    await insertRecord(db, record);
    const row = (await db.query(`select * from public.scans where result_token = $1`, [record.result_token])).rows[0];
    const pub = publicResult(row);
    expect(pub.scoreConfirmed).toBe(37);
    expect(pub.scorePossible).toBe(50);
    expect(pub.modelVersion).toBe("DQ-72 v1.1");
    expect(pub).not.toHaveProperty("email");
  });

  it("D06 Privélink is uniek → tweede rij met dezelfde code wordt geweigerd", async () => {
    const facts = volledigVoorbereid();
    const record = buildScanRecord(facts, computeResult(facts), "A".repeat(32));
    await insertRecord(db, record);
    await expect(insertRecord(db, { ...record })).rejects.toThrow();
  });

  it("D07 RLS staat aan op alle tabellen → geen toegang vanuit de browser zonder policy", async () => {
    const rows = (await db.query(`select relname, relrowsecurity from pg_class where relname in ('scans','leads','scan_history','prices')`)).rows;
    expect(rows).toHaveLength(4);
    for (const r of rows) expect(r.relrowsecurity).toBe(true);
  });

  it("D08 Prijzentabel weigert onzin → onbekende variant en negatieve prijs geven een fout", async () => {
    await expect(db.query(`insert into public.prices (product_key, variant, name, price_eur, shop, url, checked_on) values ('water','luxe','x',1,'s','u','2026-12-12')`)).rejects.toThrow();
    await expect(db.query(`insert into public.prices (product_key, variant, name, price_eur, shop, url, checked_on) values ('water','budget','x',-1,'s','u','2026-12-12')`)).rejects.toThrow();
  });
});

describe("Opslagregels", () => {
  it("P01 Privélink is lang en willekeurig → 32 tekens, nooit twee keer dezelfde", () => {
    const seen = new Set();
    for (let i = 0; i < 1000; i++) {
      const t = newResultToken();
      expect(t).toMatch(TOKEN_RE);
      seen.add(t);
    }
    expect(seen.size).toBe(1000);
  });

  it("P02 (v1.0) Medische gegevens worden niet opgeslagen → geen afhankelijkheid, voorraad of signaal in de rij", () => {
    const facts = volledigVoorbereid();
    facts.dependencies = { dailyMedication: true, poweredDevice: true };
    facts.medisch = { medicationDays: 1, deviceBackup: "geen" };
    const result = computeResult(facts, "1.0");
    expect(result.flags.some((f) => f.item === "medisch")).toBe(true); // wel in de uitslag voor de gebruiker
    const record = buildScanRecord(facts, result);
    const text = JSON.stringify(record);
    expect(record.facts.dependencies).toBeUndefined();
    expect(record.facts.medisch).toBeUndefined();
    expect(record.critical_flags.some((f) => f.item === "medisch")).toBe(false);
    expect(record.audit.find((a) => a.item === "medisch").redacted).toBe(true);
    expect(text).not.toMatch(/medicationDays|deviceBackup|dailyMedication|poweredDevice/);
  });

  it("P03 Geen urenclaim in nieuwe scans → kolom 'hours' wordt niet gevuld", () => {
    const facts = voorbeeldGezin();
    const record = buildScanRecord(facts, computeResult(facts));
    expect(record).not.toHaveProperty("hours");
  });
});
