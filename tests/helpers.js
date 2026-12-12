// Hulpfuncties voor de tests: vaste voorbeeldhuishoudens en een
// reproduceerbare generator van willekeurige huishoudens.

export function volledigVoorbereid(household = { adults: 1, phones: 1, cooking: "gas" }) {
  const people = (household.adults ?? 1) + (household.kids0_2 ?? 0) + (household.kids3_12 ?? 0) + (household.kids13 ?? 0);
  const kids = people - (household.adults ?? 1);
  return {
    household,
    drinkwater: { liters: people * 9 },
    voedsel: { daysCold: 3, daysCook: 0, babyFoodDays: 3, petSupplyDays: 3 },
    kookvoorziening: { status: "bevestigd" },
    sanitairwater: { level: 1 },
    telefoon: { charges: (household.phones ?? 1) * 3, charged: true },
    verlichting: { level: 1, checked: true },
    warmte: { level: 1 },
    afsluiten: { known: "ja" },
    ontvanger: { type: "batterij", checked: true },
    contacten: { level: 1 },
    kanalen: { known: true },
    medisch: { medicationDays: 3, deviceBackup: "bevestigd" },
    ehbo: { present: true, checked: true },
    hygiene: { level: 1 },
    contant: { amount: (household.adults ?? 1) * 70 + kids * 30 },
    documenten: { present: true },
    sleutels: { present: true },
    afspraken: { level: 1 },
    noodspullen: { level: 1 },
    netwerk: { level: 1 },
  };
}

// Het rekenvoorbeeld uit het analysedocument (gezin 2+2).
export function voorbeeldGezin() {
  return {
    household: { adults: 2, kids3_12: 2, phones: 2, cooking: "gas" },
    drinkwater: { liters: 12 },
    voedsel: { daysCold: 2, daysCook: 0 },
    kookvoorziening: { status: "niet_gecontroleerd" },
    sanitairwater: { level: 0 },
    telefoon: { charges: 2, charged: null },
    verlichting: { level: 1, checked: true },
    warmte: { level: 1 },
    afsluiten: { known: "niet_zeker" },
    ontvanger: { type: "geen" },
    contacten: { level: 1 },
    kanalen: { known: false },
    ehbo: { present: true, checked: false },
    hygiene: { level: 0.5 },
    contant: { amount: 50 },
    documenten: { present: false },
    sleutels: { present: true },
    afspraken: { level: 0.5 },
    noodspullen: { level: 0 },
    netwerk: { level: 0 },
  };
}

// Mulberry32: kleine, reproduceerbare pseudo-random generator.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const maybeNull = (r, v) => (r() < 0.15 ? null : v);

export function willekeurigHuishouden(r) {
  const household = {
    adults: 1 + Math.floor(r() * 4),
    kids0_2: r() < 0.2 ? 1 : 0,
    kids3_12: Math.floor(r() * 3),
    kids13: Math.floor(r() * 2),
    pets: r() < 0.3 ? 1 : 0,
    phones: Math.floor(r() * 4),
    hasCar: r() < 0.6,
    cooking: pick(r, ["gas", "inductie", "anders"]),
  };
  const lvl = () => maybeNull(r, pick(r, [0, 0.5, 1]));
  const f = {
    household,
    dependencies: { dailyMedication: r() < 0.3, poweredDevice: r() < 0.1 },
    car: { usable: pick(r, ["bevestigd", "niet_gecontroleerd", "nee"]) },
    drinkwater: { liters: maybeNull(r, Math.floor(r() * 60)), otherDrinksLiters: Math.floor(r() * 10), purification: r() < 0.2, unsafeSourcePlanned: r() < 0.05 },
    voedsel: { daysCold: maybeNull(r, Math.floor(r() * 5)), daysCook: maybeNull(r, Math.floor(r() * 3)), babyFoodDays: maybeNull(r, Math.floor(r() * 4)), petSupplyDays: maybeNull(r, Math.floor(r() * 4)), specialDietCovered: pick(r, [true, false, null]) },
    kookvoorziening: { status: pick(r, ["bevestigd", "niet_gecontroleerd", "niet_aanwezig", "onveilig", null]) },
    sanitairwater: { level: lvl() },
    telefoon: { charges: maybeNull(r, Math.floor(r() * 12)), charged: pick(r, [true, false, null]), viaCar: r() < 0.4 },
    verlichting: { level: lvl(), checked: r() < 0.6 },
    warmte: { level: lvl(), unsafeMethod: r() < 0.05 },
    afsluiten: { known: pick(r, ["ja", "nee", "niet_zeker"]) },
    ontvanger: { type: pick(r, ["geen", "batterij", "slinger", "auto", null]), checked: r() < 0.5 },
    contacten: { level: lvl() },
    kanalen: { known: r() < 0.5 },
    medisch: { medicationDays: maybeNull(r, Math.floor(r() * 10)), deviceBackup: pick(r, ["bevestigd", "niet_gecontroleerd", "powerbank", "geen", null]) },
    ehbo: { present: pick(r, [true, false, null]), checked: r() < 0.5 },
    hygiene: { level: lvl() },
    contant: { amount: maybeNull(r, Math.floor(r() * 400)) },
    documenten: { present: pick(r, [true, false, null]) },
    sleutels: { present: pick(r, [true, false, null]) },
    afspraken: { level: lvl() },
    noodspullen: { level: lvl() },
    netwerk: { level: lvl() },
  };
  // Soms onderdelen helemaal weglaten (niet beantwoord).
  for (const k of ["sanitairwater", "verlichting", "contacten", "netwerk"]) if (r() < 0.05) delete f[k];
  return f;
}
