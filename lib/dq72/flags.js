// Laag 4: kritieke tekorten. Staan los van de score en worden altijd getoond.
// Alle grenzen komen uit model.criticalRules (ontwerpkeuzes, configureerbaar).

import { amount } from "./facts";

export const LEVEL = {
  KRITIEK: "KRITIEK",
  AANDACHT: "AANDACHTSPUNT",
  VOLDOENDE: "VOLDOENDE",
  NIET_VASTGESTELD: "NIET_VASTGESTELD",
};

function flag(item, level, message, rule) {
  return { item, level, message, rule };
}

export function evaluateFlags(facts, items, model) {
  const r = model.criticalRules;
  const days = model.guidelines.periodDays.value;
  const hh = facts.household;
  const dep = facts.dependencies;
  const flags = [];

  // Drinkwater
  const w = items.drinkwater;
  if (w.available === null || w.available === undefined) {
    flags.push(flag("drinkwater", LEVEL.NIET_VASTGESTELD, "Het is niet bekend hoeveel drinkwater er in huis is.", "Drinkwater onbekend"));
  } else {
    const share = w.available / w.need;
    if (share < r.drinkwaterCriticalBelow.value) flags.push(flag("drinkwater", LEVEL.KRITIEK, `Er is ${Math.round(w.available)} van de geadviseerde ${w.need} liter drinkwater.`, "Minder dan de helft van het geadviseerde drinkwater"));
    else if (share < 1) flags.push(flag("drinkwater", LEVEL.AANDACHT, `Er is ${Math.round(w.available)} van de geadviseerde ${w.need} liter drinkwater.`, "Minder dan het geadviseerde drinkwater"));
  }
  if (facts.drinkwater?.unsafeSourcePlanned) {
    flags.push(flag("drinkwater", LEVEL.KRITIEK, "Regen-, vijver- of slootwater is zonder goede zuivering geen veilig drinkwater.", "Onveilige noodoplossing (RIVM)"));
  }

  // Voedsel
  const f = facts.voedsel;
  if (!f || (amount(f.daysCold) === null && amount(f.daysCook) === null)) {
    flags.push(flag("voedsel", LEVEL.NIET_VASTGESTELD, "Het is niet bekend voor hoeveel dagen er eten in huis is.", "Voedsel onbekend"));
  } else {
    const usable = items.voedsel.available ?? 0;
    if (usable < r.voedselCriticalBelowDays.value) flags.push(flag("voedsel", LEVEL.KRITIEK, "Er is minder dan 1 dag bruikbaar eten in huis.", "Minder dan 1 dag bruikbaar voedsel"));
    else if (usable < days) flags.push(flag("voedsel", LEVEL.AANDACHT, `Er is voor ${usable} van de 3 dagen bruikbaar eten.`, "Minder dan 3 dagen bruikbaar voedsel"));
    if (hh.kids0_2 > 0) {
      const b = amount(f.babyFoodDays);
      if (b === null) flags.push(flag("voedsel", LEVEL.NIET_VASTGESTELD, "Het is niet bekend of er genoeg babyvoeding is.", "Babyvoeding onbekend"));
      else if (b < r.babyFoodCriticalBelowDays.value) flags.push(flag("voedsel", LEVEL.KRITIEK, "Er is niet voor 3 dagen babyvoeding.", "Babyvoeding minder dan 3 dagen"));
    }
    if (hh.pets > 0) {
      const p = amount(f.petSupplyDays);
      if (p === null) flags.push(flag("voedsel", LEVEL.NIET_VASTGESTELD, "Het is niet bekend of er genoeg voer en water voor de huisdieren is.", "Huisdiervoorraad onbekend"));
      else if (p < r.petSuppliesAttentionBelowDays.value) flags.push(flag("voedsel", LEVEL.AANDACHT, "Er is niet voor 3 dagen voer en water voor de huisdieren.", "Huisdiervoorraad minder dan 3 dagen"));
    }
    if (f.specialDietCovered === false) flags.push(flag("voedsel", LEVEL.AANDACHT, "De voorraad is niet geschikt voor iedereen met bijzondere voeding.", "Bijzondere voeding niet gedekt"));
  }
  if (facts.kookvoorziening?.status === "onveilig") {
    flags.push(flag("voedsel", LEVEL.KRITIEK, "De gekozen manier van koken is binnen niet veilig (koolmonoxide- of brandgevaar).", "Onveilige noodoplossing"));
  }

  // Medicijnen en hulpmiddel
  if (dep.dailyMedication) {
    const m = amount(facts.medisch?.medicationDays);
    if (m === null) flags.push(flag("medisch", LEVEL.NIET_VASTGESTELD, "Het is niet bekend of er voor 3 dagen medicijnen zijn.", "Medicijnvoorraad onbekend"));
    else if (m < r.medicationCriticalBelowDays.value) flags.push(flag("medisch", LEVEL.KRITIEK, "Er zijn niet voor 3 dagen dagelijkse medicijnen. Bespreek een reservevoorraad met je apotheek of huisarts.", "Medicijnen minder dan 3 dagen"));
  }
  if (dep.poweredDevice) {
    const b = facts.medisch?.deviceBackup;
    if (b === "geen") flags.push(flag("medisch", LEVEL.KRITIEK, "Het medische hulpmiddel heeft geen energievoorziening voor als de stroom uitvalt. Bespreek dit met je leverancier of zorgverlener.", "Medisch hulpmiddel zonder bruikbare energie"));
    else if (b === "niet_gecontroleerd" || b === "powerbank") flags.push(flag("medisch", LEVEL.AANDACHT, "Controleer of de back-up van het medische hulpmiddel 72 uur volstaat, en bespreek dit met je leverancier.", "Back-up hulpmiddel niet gecontroleerd"));
    else if (b === null || b === undefined) flags.push(flag("medisch", LEVEL.NIET_VASTGESTELD, "Het is niet bekend of het medische hulpmiddel werkt zonder stroom.", "Back-up hulpmiddel onbekend"));
  }

  // Warmte
  const wa = facts.warmte;
  if (wa?.unsafeMethod) flags.push(flag("warmte", LEVEL.KRITIEK, "Verwarmen met een barbecue, terrasverwarmer, houtskool of veel kaarsen binnen is levensgevaarlijk (koolmonoxide en brand).", "Onveilige noodoplossing (brandweer)"));
  else if (!wa || wa.level === null || wa.level === undefined) flags.push(flag("warmte", LEVEL.NIET_VASTGESTELD, "Het is niet bekend hoe je warm blijft als de verwarming uitvalt.", "Warmte onbekend"));
  else if (Number(wa.level) === 0) flags.push(flag("warmte", LEVEL.AANDACHT, "Er is geen manier om warm te blijven als de verwarming uitvalt.", "Geen warmtevoorziening"));

  return flags;
}
