// Privacyverklaring: moet kloppen met wat de code werkelijk doet.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const page = read("app/privacy/page.js");
const flat = page.replace(/\s+/g, " ");

function allJs(dir) {
  return readdirSync(join(root, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(root, p)).isDirectory() ? allJs(p) : p.endsWith(".js") ? [p] : [];
  });
}

describe("Privacyverklaring", () => {
  it("PV01 Noemt verantwoordelijke, KvK-nummer en contactadres", () => {
    expect(flat).toContain("DQ Compass");
    expect(flat).toContain("42179271");
    expect(flat).toContain("info@budgetnoodpakket.nl");
  });

  it("PV02 Noemt verwerkers en locaties → Netlify in Ohio (VS), Supabase in Frankfurt, actieve e-mailaanbieder", () => {
    for (const w of ["Supabase", "Netlify", "Frankfurt", "Ohio, Verenigde Staten", "Resend", "AhaSend"]) expect(flat).toContain(w);
    expect(flat).toContain("niet uitsluitend binnen de EU");
    expect(flat).not.toMatch(/alle verwerking (vindt )?(plaats )?(binnen|in) de EU/i);
  });

  it("PV07 Beschrijft lokale medische gegevens, HMAC-misbruikpreventie en bewaartermijn van 24 uur", () => {
    expect(flat).toMatch(/medicijnen, medische hulpmiddelen en bijzondere voeding/);
    expect(flat).toMatch(/blijven op je eigen apparaat/);
    expect(flat).toMatch(/HMAC/);
    expect(flat).toMatch(/na uiterlijk 24 uur automatisch verwijderd/);
    expect(flat).toMatch(/gepseudonimiseerd persoonsgegeven/);
  });

  it("PV03 Noemt bewaartermijn, rechten en klachtrecht bij de AP", () => {
    expect(flat).toContain("24 maanden");
    expect(flat).toContain("autoriteitpersoonsgegevens.nl");
    expect(flat).toMatch(/in te zien.*corrigeren.*verwijderen/);
  });

  it("PV04 'Geen cookies of trackers' klopt met de code", () => {
    expect(flat).toContain("geen cookies");
    for (const f of [...allJs("app"), ...allJs("components"), ...allJs("lib")]) {
      expect(read(f), f).not.toMatch(/document\.cookie|gtag\(|googletagmanager|plausible|hotjar|fbq\(/i);
    }
  });

  it("PV05 'E-mailadres niet in database' klopt met de verzendcode en migratie", () => {
    const send = read("lib/report/send.js");
    expect(send).toMatch(/insert\(\{ scan_id: scan\.id, email_hash: hash \}\)/);
    expect(send).not.toMatch(/insert\(\{[^}]*\bemail\s*[:,}]/);
    expect(read("supabase/migrations/003_report_sends.sql")).not.toMatch(/\bemail text/);
  });

  it("PV06 Oude tips-route is verwijderd; footer en formulier linken naar /privacy", () => {
    expect(existsSync(join(root, "app/api/lead/route.js"))).toBe(false);
    expect(read("app/layout.js")).toContain('href="/privacy"');
    expect(read("components/ResultView.js")).toContain('href="/privacy"');
  });
});
