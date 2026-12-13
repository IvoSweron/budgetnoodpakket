// Centrale invoercontrole voor de API (DQ-72 v1.1).
//
// Alleen bekende velden met het juiste type en een geldige waarde komen door.
// Medische en dieetgegevens worden actief geweigerd: die horen de browser
// niet te verlaten. Zo komt er geen ongecontroleerde JSON in Supabase.

export const MAX_BODY_BYTES = 8 * 1024; // 8 KB: een volledige scan is ruim onder 2 KB
export const SUPPORTED_MODEL_VERSIONS = ["DQ-72 v1.1"];

const LEVELS = [0, 0.5, 1];
const T = {
  int: (min, max) => ({ kind: "int", min, max }),
  num: (min, max, nullable = true) => ({ kind: "num", min, max, nullable }),
  bool: (nullable = true) => ({ kind: "bool", nullable }),
  enumOf: (values, nullable = true) => ({ kind: "enum", values, nullable }),
  level: () => ({ kind: "enum", values: LEVELS, nullable: true }),
};

// Toegestane velden per onderdeel. Alles wat hier niet staat, wordt geweigerd.
export const FACTS_SCHEMA = {
  household: {
    adults: T.int(1, 20), kids0_2: T.int(0, 20), kids3_12: T.int(0, 20), kids13: T.int(0, 20),
    pets: T.int(0, 20), phones: T.int(0, 20), hasCar: T.bool(false),
    housing: T.enumOf(["eengezinswoning", "appartement_lift", "appartement_zonder_lift"]),
    cooking: T.enumOf(["gas", "inductie", "anders"], false),
  },
  car: { usable: T.enumOf(["bevestigd", "niet_gecontroleerd", "nee"]) },
  drinkwater: { liters: T.num(0, 10000), otherDrinksLiters: T.num(0, 10000), purification: T.bool(), unsafeSourcePlanned: T.bool() },
  voedsel: { daysCold: T.num(0, 365), daysCook: T.num(0, 365), babyFoodDays: T.num(0, 365), petSupplyDays: T.num(0, 365) },
  kookvoorziening: { status: T.enumOf(["bevestigd", "niet_gecontroleerd", "niet_aanwezig", "onveilig"]) },
  sanitairwater: { level: T.level() },
  telefoon: { charges: T.num(0, 1000), charged: T.bool(), viaCar: T.bool() },
  verlichting: { level: T.level(), checked: T.bool() },
  warmte: { level: T.level(), unsafeMethod: T.bool() },
  afsluiten: { known: T.enumOf(["ja", "nee", "niet_zeker"]) },
  ontvanger: { type: T.enumOf(["geen", "batterij", "slinger", "auto"]), checked: T.bool() },
  contacten: { level: T.level() },
  kanalen: { known: T.bool() },
  ehbo: { present: T.bool(), checked: T.bool() },
  hygiene: { level: T.level() },
  contant: { amount: T.num(0, 1_000_000) },
  documenten: { present: T.bool() },
  sleutels: { present: T.bool() },
  afspraken: { level: T.level() },
  noodspullen: { level: T.level() },
  netwerk: { level: T.level() },
};

// Velden die nooit naar de server mogen (lokale medische check).
export const FORBIDDEN = {
  topLevel: ["dependencies", "medisch", "medicalRedacted"],
  household: ["specialDiet"],
  voedsel: ["specialDietCovered"],
};

const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

function checkValue(spec, v) {
  if (v === undefined) return true; // onderdeel niet beantwoord = toegestaan
  if (v === null) return spec.kind !== "int" && spec.nullable !== false;
  switch (spec.kind) {
    case "int": return Number.isInteger(v) && v >= spec.min && v <= spec.max;
    case "num": return typeof v === "number" && Number.isFinite(v) && v >= spec.min && v <= spec.max;
    case "bool": return typeof v === "boolean";
    case "enum": return spec.values.includes(v);
    default: return false;
  }
}

// Geeft { ok: true, facts } of { ok: false, reason, field }.
export function validateFacts(facts) {
  if (!isPlainObject(facts)) return { ok: false, reason: "geen_object", field: "facts" };
  for (const key of Object.keys(facts)) {
    if (FORBIDDEN.topLevel.includes(key)) return { ok: false, reason: "medisch_niet_toegestaan", field: key };
    const section = own(FACTS_SCHEMA, key) ? FACTS_SCHEMA[key] : null;
    if (!section) return { ok: false, reason: "onbekend_veld", field: key };
    const value = facts[key];
    if (!isPlainObject(value)) return { ok: false, reason: "ongeldige_structuur", field: key };
    for (const sub of Object.keys(value)) {
      if (own(FORBIDDEN, key) && FORBIDDEN[key].includes(sub)) return { ok: false, reason: "medisch_niet_toegestaan", field: `${key}.${sub}` };
      const spec = own(section, sub) ? section[sub] : null;
      if (!spec) return { ok: false, reason: "onbekend_veld", field: `${key}.${sub}` };
      if (!checkValue(spec, value[sub])) return { ok: false, reason: "ongeldige_waarde", field: `${key}.${sub}` };
    }
  }
  if (!facts.household) return { ok: false, reason: "ontbrekend_veld", field: "household" };
  return { ok: true, facts };
}

// Leest en controleert de ruwe body: grootte, geldige JSON, alleen bekende
// velden op het hoogste niveau.
export async function readJsonBody(request, allowedKeys) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY_BYTES) return { ok: false, status: 413, reason: "te_groot" };
  let text;
  try { text = await request.text(); } catch { return { ok: false, status: 400, reason: "ongeldige_json" }; }
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) return { ok: false, status: 413, reason: "te_groot" };
  let body;
  try { body = JSON.parse(text); } catch { return { ok: false, status: 400, reason: "ongeldige_json" }; }
  if (!isPlainObject(body)) return { ok: false, status: 400, reason: "ongeldige_structuur" };
  for (const k of Object.keys(body)) {
    if (!allowedKeys.includes(k)) return { ok: false, status: 400, reason: "onbekend_veld", field: k };
  }
  return { ok: true, body };
}

export function checkModelVersion(v) {
  return SUPPORTED_MODEL_VERSIONS.includes(v);
}
