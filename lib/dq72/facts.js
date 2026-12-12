// Huishoudfeiten: de enige invoer van de rekenkern.
// De vragen (stap 3) zetten antwoorden om naar dit formaat. De rekenkern
// kijkt nooit naar ruwe antwoorden, zodat de vragenroute de score niet
// kan beïnvloeden.
//
// Afspraken voor alle velden:
//   - Ontbreekt een onderdeel helemaal (undefined), dan is het niet beantwoord: status 'onbekend'.
//   - null bij een hoeveelheid of keuze betekent 'weet ik niet': status 'onbekend'.
//   - Niveaus (ordinaal) zijn 0, 0.5 of 1.
//
// Overzicht van het formaat (alle onderdelen optioneel):
// {
//   household: { adults, kids0_2, kids3_12, kids13, pets, phones, hasCar, cooking: 'gas'|'inductie'|'anders' },
//   dependencies: { dailyMedication: bool, poweredDevice: bool },
//   car: { usable: 'bevestigd'|'niet_gecontroleerd'|'nee' },
//   drinkwater: { liters, otherDrinksLiters, purification: bool, unsafeSourcePlanned: bool },
//   voedsel: { daysCold, daysCook, babyFoodDays, petSupplyDays, specialDietCovered: bool|null },
//   kookvoorziening: { status: 'bevestigd'|'niet_gecontroleerd'|'niet_aanwezig'|'onveilig'|null },
//   sanitairwater: { level },
//   telefoon: { charges, charged: bool|null, viaCar: bool },
//   verlichting: { level, checked: bool },
//   warmte: { level, unsafeMethod: bool },
//   afsluiten: { known: 'ja'|'nee'|'niet_zeker' },
//   ontvanger: { type: 'geen'|'batterij'|'slinger'|'auto'|null, checked: bool },
//   contacten: { level },
//   kanalen: { known: bool },
//   medisch: { medicationDays, deviceBackup: 'bevestigd'|'niet_gecontroleerd'|'powerbank'|'geen'|null },
//   ehbo: { present: bool|null, checked: bool },
//   hygiene: { level },
//   contant: { amount },
//   documenten: { present: bool|null },
//   sleutels: { present: bool|null },
//   afspraken: { level }, noodspullen: { level }, netwerk: { level }
// }

const MAX_PEOPLE = 20;
const MAX_AMOUNT = 1_000_000;

function count(v, min = 0, max = MAX_PEOPLE) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

// Hoeveelheid: null blijft null (weet ik niet), negatief of onzin wordt 0.
export function amount(v) {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(MAX_AMOUNT, n));
}

export function level(v) {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  if (n >= 1) return 1;
  if (n >= 0.5) return 0.5;
  return 0;
}

export function normalizeFacts(input = {}) {
  const h = input.household || {};
  const household = {
    adults: count(h.adults ?? 1, 1),
    kids0_2: count(h.kids0_2),
    kids3_12: count(h.kids3_12),
    kids13: count(h.kids13),
    pets: count(h.pets),
    phones: count(h.phones ?? 1, 0),
    hasCar: Boolean(h.hasCar),
    cooking: ["gas", "inductie", "anders"].includes(h.cooking) ? h.cooking : "anders",
  };
  const d = input.dependencies || {};
  return {
    ...input,
    household,
    dependencies: {
      dailyMedication: Boolean(d.dailyMedication),
      poweredDevice: Boolean(d.poweredDevice),
    },
  };
}

export function persons(household) {
  return household.adults + household.kids0_2 + household.kids3_12 + household.kids13;
}

export function children(household) {
  return household.kids0_2 + household.kids3_12 + household.kids13;
}
