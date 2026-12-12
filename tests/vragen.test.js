// Tests voor de adaptieve vragenroute: de route mag de score nooit beïnvloeden.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nextStep, answersToFacts, walk } from "../lib/dq72/flow";
import { computeResult, getModel } from "../lib/dq72";
import { rng } from "./helpers";

// Vult alle open vragen in met een kiesfunctie, tot de route klaar is.
function complete(answers, choose) {
  const a = { ...answers };
  let guard = 0;
  for (let cur = nextStep(a); cur && guard < 200; cur = nextStep(a), guard++) a[cur.step.id] = choose(cur);
  return a;
}

const BEST = {
  p_huishouden: { adults: 2, kids0_2: 0, kids3_12: 2, kids13: 0 },
  p_huisdieren: 0, p_woning: "eengezinswoning", p_koken: "gas", p_auto: false, p_telefoons: 2,
  p_medicijnen: false, p_hulpmiddel: false, p_dieet: false,
  w_genoeg: "ja", v_genoeg: "ja", w_sanitair: 1,
  e_telefoon: "ja", e_telefoon_hoe: "powerbank", e_powerbank_keer: 6, e_powerbank_vol: true,
  e_licht: 1, e_licht_batterijen: true, e_warmte: "dekens", e_afsluiten: "ja",
  c_radio: "batterij", c_radio_getest: true, c_contacten: 1, c_kanalen: true,
  g_ehbo: "nagekeken", g_hygiene: 1,
  m_contant: "ja", m_documenten: true, m_sleutels: true,
  n_afspraken: 1, n_noodspullen: 1, n_netwerk: 1,
};

describe("Vragenroute", () => {
  it("V01 Beste antwoorden overal → route klaar, score 100, geen signalen", () => {
    expect(nextStep(BEST)).toBeNull();
    const r = computeResult(answersToFacts(BEST));
    expect(r.scoreConfirmed).toBe(100);
    expect(r.flags).toHaveLength(0);
  });

  it("V02 Water: 'ja, 36 liter' en 'nee → 36 liter ingevuld' → zelfde feiten en score", () => {
    const viaNee = { ...BEST, w_genoeg: "nee", w_liters: 36 };
    expect(answersToFacts(viaNee).drinkwater).toEqual(answersToFacts(BEST).drinkwater);
    expect(computeResult(answersToFacts(viaNee)).scoreConfirmed).toBe(computeResult(answersToFacts(BEST)).scoreConfirmed);
  });

  it("V03 Contant geld: 'ja' en 'nee → €200 ingevuld' → zelfde score", () => {
    const viaNee = { ...BEST, m_contant: "nee", m_bedrag: 200 };
    expect(computeResult(answersToFacts(viaNee)).audit).toEqual(computeResult(answersToFacts(BEST)).audit);
  });

  it("V04 Water 'weet ik niet' → liters onbekend, geen bevestigde dekking", () => {
    const a = { ...BEST, w_genoeg: "weet_niet", w_liters: null, w_andere_dranken: 0, w_bron: "nee" };
    const r = computeResult(answersToFacts(a));
    const w = r.audit.find((x) => x.item === "drinkwater");
    expect(w.status).toBe("onbekend");
    expect(w.coverageConfirmed).toBe(0);
  });

  it("V05 Antwoord op een verborgen vraag telt niet → babyvoeding zonder baby wordt genegeerd", () => {
    const a = { ...BEST, v_baby: 0 };
    expect(answersToFacts(a).voedsel.babyFoodDays).toBeUndefined();
    expect(computeResult(answersToFacts(a)).scoreConfirmed).toBe(100);
  });

  it("V06 Eerder antwoord wijzigen maakt afhankelijk antwoord ongeldig → autoradio vervalt zonder auto", () => {
    const metAuto = { ...BEST, p_auto: true, c_radio: "auto", e_auto: "bevestigd" };
    expect(answersToFacts(metAuto).ontvanger.type).toBe("auto");
    const zonderAuto = { ...metAuto, p_auto: false };
    expect(answersToFacts(zonderAuto).ontvanger).toBeUndefined();
    expect(nextStep(zonderAuto).step.id).toBe("c_radio");
  });

  it("V07 Gekookt voedsel zonder kooktoestel → telt niet, met barbecue binnen → KRITIEK", () => {
    const a = { ...BEST, v_genoeg: "nee", v_koud_dagen: 1, v_kook_dagen: 2, v_kooktoestel: "niets" };
    expect(computeResult(answersToFacts(a)).audit.find((x) => x.item === "voedsel").coverageConfirmed).toBeCloseTo(1 / 3, 4);
    const b = { ...a, v_kooktoestel: "binnen_bbq" };
    expect(computeResult(answersToFacts(b)).flags.some((f) => f.level === "KRITIEK" && f.item === "voedsel")).toBe(true);
  });

  it("V08 Inductie → optie 'gasfornuis' wordt niet aangeboden", () => {
    const a = { ...BEST, p_koken: "inductie", v_genoeg: "nee", v_koud_dagen: 1, v_kook_dagen: 2 };
    const cur = nextStep(a);
    expect(cur.step.id).toBe("v_kooktoestel");
    expect(cur.options.map((o) => o.value)).not.toContain("gasfornuis");
  });

  it("V09 Richtlijnen in de vraagtekst → 36 liter en €200 voor gezin 2+2", () => {
    const a = { p_huishouden: BEST.p_huishouden, p_huisdieren: 0, p_woning: "eengezinswoning", p_koken: "gas", p_auto: false, p_telefoons: 2, p_medicijnen: false, p_hulpmiddel: false, p_dieet: false };
    expect(nextStep(a).title).toMatch(/36 liter/);
    const { m_contant, m_documenten, m_sleutels, n_afspraken, n_noodspullen, n_netwerk, ...totGeld } = BEST;
    const cur = nextStep(totGeld);
    expect(cur.step.id).toBe("m_contant");
    expect(cur.title).toMatch(/€200/);
  });

  it("V10 Alle routes (1.000 willekeurige) → eindigen, geldige score, elk onderdeel beantwoord of niet van toepassing", () => {
    const r = rng(42);
    const items = Object.keys(getModel().items);
    let minSteps = Infinity, maxSteps = 0;
    for (let i = 0; i < 1000; i++) {
      const a = complete({}, (cur) => {
        if (cur.step.type === "household") return { adults: 1 + Math.floor(r() * 3), kids0_2: r() < 0.2 ? 1 : 0, kids3_12: Math.floor(r() * 3), kids13: Math.floor(r() * 2) };
        if (cur.step.type === "number") return r() < 0.2 ? null : Math.floor(r() * 80);
        return cur.options[Math.floor(r() * cur.options.length)].value;
      });
      expect(nextStep(a)).toBeNull();
      const steps = walk(a).visible.length;
      minSteps = Math.min(minSteps, steps); maxSteps = Math.max(maxSteps, steps);
      const res = computeResult(answersToFacts(a));
      expect(res.scoreConfirmed).toBeGreaterThanOrEqual(0);
      expect(res.scorePossible).toBeLessThanOrEqual(100);
      for (const item of items) {
        const au = res.audit.find((x) => x.item === item);
        expect(au.notes).not.toContain("Niet beantwoord");
      }
    }
    expect(minSteps).toBeGreaterThanOrEqual(20);
    expect(maxSteps).toBeLessThanOrEqual(45);
  });

  it("V11 Geen urenclaim meer op de scanpagina → geen 'houden het … uur vol'", () => {
    const src = readFileSync(join(__dirname, "..", "app", "scan", "page.js"), "utf8");
    expect(src).not.toMatch(/uur vol|van de 72 uur/);
  });
});
