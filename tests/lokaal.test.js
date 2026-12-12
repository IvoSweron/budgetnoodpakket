// Tests voor lokale noodinformatie. PDOK wordt nagebootst met antwoorden in
// precies het formaat dat de diensten op 12 december 2026 teruggaven.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lookupPostcode, parsePoint } from "../lib/local-info/lookup";
import { REGIONS, OMROEPEN, findRegion, SOURCES } from "../lib/local-info/data";

const LOC_UTRECHT = { response: { numFound: 375, docs: [{ woonplaatsnaam: "Utrecht", gemeentenaam: "Utrecht", provincienaam: "Utrecht", centroide_ll: "POINT(5.11881004 52.0906819)" }] } };
const feat = (jaar, code, naam) => ({ properties: { jaarcode: jaar, statcode: code, statnaam: naam } });
const REGIO_UTRECHT = { features: [feat(2016, "VR09", "Utrecht"), feat(2025, "VR09", "Utrecht"), feat(2020, "VR09", "Utrecht")] };

function mockFetch(routes) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    for (const [part, body, status = 200] of routes) {
      if (url.includes(part)) {
        if (body instanceof Error) throw body;
        return { ok: status < 400, status, json: async () => body };
      }
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { impl, calls };
}

describe("Lokale noodinformatie", () => {
  it("L01 Postcode 3511 → Utrecht, veiligheidsregio Utrecht, Radio M Utrecht 93.1 FM", async () => {
    const { impl, calls } = mockFetch([["locatieserver", LOC_UTRECHT], ["veiligheidsregio", REGIO_UTRECHT]]);
    const r = await lookupPostcode("3511", { fetchImpl: impl });
    expect(r.ok).toBe(true);
    expect(r.gemeente).toBe("Utrecht");
    expect(r.veiligheidsregio).toBe("Utrecht");
    expect(r.indelingsjaar).toBe(2025);
    expect(r.rampenzender.name).toBe("Radio M Utrecht");
    expect(r.rampenzender.fm).toContainEqual(["Lopik", "93.1"]);
    expect(calls[0]).toContain("postcode%3A3511");
  });

  it("L02 Nieuwste indeling wordt gekozen → jaarcode 2025 boven 2016 en 2020", async () => {
    const { impl } = mockFetch([["locatieserver", LOC_UTRECHT], ["veiligheidsregio", { features: [feat(2016, "VR99", "Oud"), feat(2025, "VR24", "Limburg-Zuid")] }]]);
    const r = await lookupPostcode("6211", { fetchImpl: impl });
    expect(r.veiligheidsregio).toBe("Limburg-Zuid");
    expect(r.rampenzender.name).toBe("L1 Radio (Limburg)");
  });

  it("L03 Regiodienst onbereikbaar → wel gemeente en provincie, geen verzonnen rampenzender", async () => {
    const { impl } = mockFetch([["locatieserver", LOC_UTRECHT], ["veiligheidsregio", new Error("netwerk")]]);
    const r = await lookupPostcode("3511", { fetchImpl: impl });
    expect(r.ok).toBe(true);
    expect(r.gemeente).toBe("Utrecht");
    expect(r.veiligheidsregio).toBeNull();
    expect(r.rampenzender).toBeNull();
  });

  it("L04 Onbekende postcode → 'niet gevonden'", async () => {
    const { impl } = mockFetch([["locatieserver", { response: { numFound: 0, docs: [] } }]]);
    expect((await lookupPostcode("9999", { fetchImpl: impl })).reason).toBe("postcode_niet_gevonden");
  });

  it("L05 Ongeldige invoer → geen verzoek naar PDOK", async () => {
    const { impl, calls } = mockFetch([]);
    for (const pc of ["0123", "12", "abcd", "12345", "1234AB"]) {
      expect((await lookupPostcode(pc, { fetchImpl: impl })).reason).toBe("ongeldige_postcode");
    }
    expect(calls).toHaveLength(0);
  });

  it("L06 Postcodedienst onbereikbaar → nette foutmelding", async () => {
    const { impl } = mockFetch([["locatieserver", new Error("netwerk")]]);
    expect((await lookupPostcode("3511", { fetchImpl: impl })).reason).toBe("dienst_niet_bereikbaar");
  });

  it("L07 Alle 25 veiligheidsregio's hebben een omroep met minstens één FM-frequentie", () => {
    expect(REGIONS).toHaveLength(25);
    expect(new Set(REGIONS.map((r) => r.code)).size).toBe(25);
    for (const r of REGIONS) {
      const o = OMROEPEN[r.omroep];
      expect(o, r.name).toBeDefined();
      expect(o.fm.length).toBeGreaterThan(0);
    }
    expect(new Set(REGIONS.map((r) => r.omroep)).size).toBe(13);
  });

  it("L08 FM-frequenties liggen in de FM-band (87,5–108 MHz)", () => {
    for (const o of Object.values(OMROEPEN)) for (const [, mhz] of o.fm) {
      expect(Number(mhz)).toBeGreaterThanOrEqual(87.5);
      expect(Number(mhz)).toBeLessThanOrEqual(108);
    }
  });

  it("L09 Regio's worden herkend op code én op naam (ook 'Hollands-Midden' en 'Limburg-Zuid')", () => {
    expect(findRegion("Limburg-Zuid", "VR24").omroep).toBe("l1");
    expect(findRegion("Hollands Midden").omroep).toBe("radio_west");
    expect(findRegion("Fryslân").omroep).toBe("omrop_fryslan");
    expect(findRegion("onbekend", "VR17").omroep).toBe("radio_rijnmond");
    expect(findRegion("onbekend", "VR99")).toBeNull();
  });

  it("L10 Coördinaat uit PDOK wordt goed gelezen", () => {
    expect(parsePoint("POINT(5.11881004 52.0906819)")).toEqual({ lon: 5.11881004, lat: 52.0906819 });
    expect(parsePoint("onzin")).toBeNull();
  });

  it("L11 Elke bron heeft een URL en controledatum", () => {
    for (const s of Object.values(SOURCES)) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("L12 Geen opvanglocaties en geen opslag van de postcode", () => {
    const api = readFileSync(join(__dirname, "..", "app", "api", "local-info", "route.js"), "utf8");
    expect(api).not.toMatch(/supabase|insert|console\.log/i);
    const card = readFileSync(join(__dirname, "..", "app", "noodkaart", "page.js"), "utf8");
    expect(card).not.toMatch(/fetch\(["'`]\/api\/(scan|lead)/);
  });
});
