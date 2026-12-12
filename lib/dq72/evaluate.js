// Laag 1 t/m 3: behoefte, dekking en bruikbaarheid per onderdeel.
// Elk onderdeel levert: status, ondergrens (bevestigd), bovengrens (mogelijk),
// en waar van toepassing behoefte, beschikbaar en tekort.

import { amount, level, persons, children } from "./facts";

export const S = {
  BEVESTIGD: "bevestigd",
  NIET_GECONTROLEERD: "niet_gecontroleerd",
  ONBEKEND: "onbekend",
  NIET_AANWEZIG: "niet_aanwezig",
  NVT: "niet_van_toepassing",
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Status afleiden uit onder- en bovengrens en de zekerheid van de delen.
function derive(lower, upper, anyUnknown) {
  lower = clamp01(lower);
  upper = Math.max(lower, clamp01(upper));
  let status;
  if (upper - lower < 1e-9) status = lower > 0 ? S.BEVESTIGD : S.NIET_AANWEZIG;
  else status = anyUnknown ? S.ONBEKEND : S.NIET_GECONTROLEERD;
  return { status, lower, upper };
}

function unknownItem(note) {
  return { status: S.ONBEKEND, lower: 0, upper: 1, notes: note ? [note] : [] };
}

function ordinal(fact) {
  if (!fact) return unknownItem("Niet beantwoord");
  const lv = level(fact.level);
  if (lv === null) return unknownItem();
  if (lv > 0 && fact.checked === false) return derive(0, lv, false);
  return derive(lv, lv, false);
}

function presence(fact, needsCheck = false) {
  if (!fact || fact.present === undefined) return unknownItem("Niet beantwoord");
  if (fact.present === null) return unknownItem();
  if (!fact.present) return derive(0, 0, false);
  if (needsCheck && fact.checked !== true) return derive(0, 1, false);
  return derive(1, 1, false);
}

function carState(facts) {
  if (!facts.household.hasCar) return "nee";
  return facts.car?.usable ?? "niet_gecontroleerd";
}

export function evaluateItems(facts, model) {
  const g = model.guidelines;
  const days = g.periodDays.value;
  const hh = facts.household;
  const dep = facts.dependencies;
  const out = {};

  // --- Drinkwater (mensen) ---------------------------------------------
  {
    const need = persons(hh) * g.drinkwaterLitersPerPersonPerDay.value * days;
    const f = facts.drinkwater;
    if (!f || amount(f.liters) === null) {
      const extra = f ? clamp01((amount(f.otherDrinksLiters) || 0) / need) : 0;
      out.drinkwater = { ...unknownItem(f ? undefined : "Niet beantwoord"), need, unit: "liter", available: null, shortage: null };
      if (extra > 0) out.drinkwater.notes.push("Andere dranken opgegeven; telt niet als bevestigd drinkwater");
    } else {
      const liters = amount(f.liters);
      const D = clamp01(liters / need);
      const cap = model.designChoices.otherDrinksMaxShareOfWaterNeed.value;
      const otherLiters = (amount(f.otherDrinksLiters) || 0) + (f.purification ? need * cap : 0);
      const extra = Math.min(cap, otherLiters / need);
      out.drinkwater = {
        ...derive(D, D + extra, false),
        // De hoeveelheid drinkwater is bekend; andere dranken verhogen alleen de
        // mogelijke score en maken het onderdeel niet onzeker.
        status: liters > 0 ? S.BEVESTIGD : S.NIET_AANWEZIG,
        need, unit: "liter", available: liters,
        shortage: Math.max(0, need - liters),
        reserve: Math.max(0, liters - need),
        notes: extra > 0 ? ["Andere dranken of zuivering tellen alleen als mogelijke dekking (max. 25%)"] : [],
        guideline: "drinkwaterLitersPerPersonPerDay",
      };
    }
  }

  // --- Voedsel (incl. baby en huisdier, bereiding als voorwaarde) ---------
  {
    const f = facts.voedsel;
    const cook = facts.kookvoorziening?.status;
    const deps = [];
    const parts = [];
    if (!f) {
      out.voedsel = { ...unknownItem("Niet beantwoord"), need: days, unit: "dagen" };
    } else {
      const cold = amount(f.daysCold);
      const cooked = amount(f.daysCook);
      let lowDays, highDays, unknown = false;
      if (cold === null && cooked === null) {
        lowDays = 0; highDays = days; unknown = true;
      } else {
        lowDays = cold ?? 0;
        highDays = cold ?? 0;
        if (cooked === null) { highDays = days; unknown = true; }
        else if (cooked > 0) {
          deps.push("Voedsel dat gekookt moet worden telt alleen met een bruikbare kookvoorziening");
          if (cook === S.BEVESTIGD) { lowDays += cooked; highDays += cooked; }
          else if (cook === "niet_gecontroleerd" || cook === null || cook === undefined) { highDays += cooked; if (cook == null) unknown = true; }
          // niet_aanwezig of onveilig: gekookt voedsel telt niet
        }
        if (cold === null) { highDays = days; unknown = true; }
      }
      parts.push([lowDays / days, highDays / days]);

      if (hh.kids0_2 > 0) {
        const b = amount(f.babyFoodDays);
        deps.push("Babyvoeding moet ook voor 3 dagen aanwezig zijn");
        if (b === null) { parts.push([0, 1]); unknown = true; } else parts.push([b / days, b / days]);
      }
      if (hh.pets > 0) {
        const p = amount(f.petSupplyDays);
        deps.push("Voer en water voor huisdieren moeten ook voor 3 dagen aanwezig zijn");
        if (p === null) { parts.push([0, 1]); unknown = true; } else parts.push([p / days, p / days]);
      }
      const lower = Math.min(...parts.map((p) => clamp01(p[0])));
      const upper = Math.min(...parts.map((p) => clamp01(p[1])));
      out.voedsel = {
        ...derive(lower, upper, unknown),
        need: days, unit: "dagen", available: Math.min(lowDays, days),
        shortage: Math.max(0, days - lowDays), dependencies: deps, notes: [],
      };
    }
  }

  out.sanitairwater = ordinal(facts.sanitairwater);

  // --- Telefoon opladen (gedeelde powerbank: eerst medisch hulpmiddel) ----
  {
    if (hh.phones === 0) {
      out.telefoon = { status: S.NVT, lower: 0, upper: 0, notes: ["Geen telefoon die bruikbaar moet blijven"] };
    } else {
      const need = hh.phones * g.phoneChargesPerPhonePerDay.value * days;
      const f = facts.telefoon;
      const deps = [];
      const pbToDevice = dep.poweredDevice && facts.medisch?.deviceBackup === "powerbank";
      let pbLow = 0, pbHigh = 0, unknown = false, charges = null;
      if (!f || amount(f.charges) === null) { pbHigh = 1; unknown = true; }
      else {
        charges = pbToDevice ? 0 : amount(f.charges);
        if (pbToDevice) deps.push("De powerbank is eerst nodig voor het medische hulpmiddel en telt niet voor telefoons");
        const D = clamp01(charges / need);
        if (f.charged === true) { pbLow = D; pbHigh = D; } else { pbHigh = D; }
      }
      let carLow = 0, carHigh = 0;
      if (f?.viaCar && hh.hasCar) {
        const c = carState(facts);
        deps.push("Opladen via de auto hangt af van brandstof en accu");
        if (c === "bevestigd") { carLow = 1; carHigh = 1; } else if (c === "niet_gecontroleerd") carHigh = 1;
      }
      const lower = Math.max(pbLow, carLow);
      const upper = Math.max(pbHigh, carHigh);
      const r = derive(lower, upper, unknown && carLow < 1);
      out.telefoon = { ...r, need, unit: "laadbeurten", available: charges, shortage: charges === null ? null : Math.max(0, need - charges), dependencies: deps, notes: [], guideline: "phoneChargesPerPhonePerDay" };
    }
  }

  out.verlichting = ordinal(facts.verlichting);

  // --- Warmte (onveilige methode telt niet) -------------------------------
  {
    const f = facts.warmte;
    if (f?.unsafeMethod) out.warmte = { ...derive(0, 0, false), notes: ["Onveilige verwarmingsmethode telt niet mee"] };
    else out.warmte = ordinal(f);
  }

  // --- Kennis --------------------------------------------------------------
  {
    const k = facts.afsluiten?.known;
    if (k === undefined) out.afsluiten = unknownItem("Niet beantwoord");
    else if (k === "ja") out.afsluiten = derive(1, 1, false);
    else if (k === "niet_zeker") out.afsluiten = derive(0, 1, false);
    else out.afsluiten = derive(0, 0, false);
  }
  {
    const k = facts.kanalen?.known;
    out.kanalen = k === undefined ? unknownItem("Niet beantwoord") : derive(k === true ? 1 : 0, k === true ? 1 : 0, false);
  }

  // --- Ontvanger zonder stroom en internet ---------------------------------
  {
    const f = facts.ontvanger;
    if (!f || f.type === undefined || f.type === null) out.ontvanger = unknownItem(f ? undefined : "Niet beantwoord");
    else if (f.type === "geen") out.ontvanger = derive(0, 0, false);
    else if (f.type === "auto") {
      const c = carState(facts);
      out.ontvanger = { ...(c === "bevestigd" ? derive(1, 1, false) : c === "niet_gecontroleerd" ? derive(0, 1, false) : derive(0, 0, false)), dependencies: ["Autoradio hangt af van brandstof en accu"] };
    } else out.ontvanger = f.checked === true ? derive(1, 1, false) : derive(0, 1, false);
  }

  out.contacten = ordinal(facts.contacten);

  // --- Medicijnen en hulpmiddelen (laagste van beide telt) ------------------
  {
    if (!dep.dailyMedication && !dep.poweredDevice) {
      out.medisch = { status: S.NVT, lower: 0, upper: 0, notes: ["Geen dagelijkse medicijnen of hulpmiddel op stroom"] };
    } else {
      const f = facts.medisch || {};
      const parts = [];
      let unknown = false;
      const deps = [];
      if (dep.dailyMedication) {
        const m = amount(f.medicationDays);
        if (m === null) { parts.push([0, 1]); unknown = true; } else parts.push([m / days, m / days]);
      }
      if (dep.poweredDevice) {
        const b = f.deviceBackup;
        deps.push("Medisch hulpmiddel heeft een energievoorziening voor 72 uur nodig");
        if (b === "bevestigd") parts.push([1, 1]);
        else if (b === "geen") parts.push([0, 0]);
        else if (b === "niet_gecontroleerd" || b === "powerbank") parts.push([0, 1]);
        else { parts.push([0, 1]); unknown = true; }
      }
      const lower = Math.min(...parts.map((p) => clamp01(p[0])));
      const upper = Math.min(...parts.map((p) => clamp01(p[1])));
      out.medisch = { ...derive(lower, upper, unknown), need: days, unit: "dagen", dependencies: deps, notes: [] };
    }
  }

  out.ehbo = presence(facts.ehbo, true);
  out.hygiene = ordinal(facts.hygiene);

  // --- Contant geld ---------------------------------------------------------
  {
    const need = hh.adults * g.cashPerAdult.value + children(hh) * g.cashPerChild.value;
    const a = facts.contant ? amount(facts.contant.amount) : null;
    if (a === null) out.contant = { ...unknownItem(facts.contant ? undefined : "Niet beantwoord"), need, unit: "euro", available: null, shortage: null };
    else {
      const D = clamp01(a / need);
      out.contant = { ...derive(D, D, false), need, unit: "euro", available: a, shortage: Math.max(0, need - a), reserve: Math.max(0, a - need), notes: [], guideline: "cashPerAdult" };
    }
  }

  out.documenten = presence(facts.documenten);
  out.sleutels = presence(facts.sleutels);
  out.afspraken = ordinal(facts.afspraken);
  out.noodspullen = ordinal(facts.noodspullen);
  out.netwerk = ordinal(facts.netwerk);

  for (const k of Object.keys(out)) {
    out[k].notes = out[k].notes || [];
    out[k].dependencies = out[k].dependencies || [];
  }
  return out;
}
