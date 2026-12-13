// Splitst de antwoorden van een huishouden in:
// - serverFacts: alles wat voor de voorbereidingsscore (DQ-72 v1.1) nodig is.
//   Dit is het enige dat ooit de browser verlaat.
// - localFacts: medische afhankelijkheden en dieet/allergie. Blijven
//   uitsluitend in het werkgeheugen van de browser (privacybesluit
//   13 december 2026).

export const LOCAL_ONLY = {
  topLevel: ["dependencies", "medisch"],
  household: ["specialDiet"],
  voedsel: ["specialDietCovered"],
};

export function splitFacts(facts = {}) {
  const serverFacts = {};
  const localFacts = {};
  for (const [key, value] of Object.entries(facts || {})) {
    if (LOCAL_ONLY.topLevel.includes(key)) {
      localFacts[key] = value;
      continue;
    }
    const localFields = LOCAL_ONLY[key];
    if (localFields && value && typeof value === "object") {
      const keep = {};
      for (const [k, v] of Object.entries(value)) {
        if (localFields.includes(k)) {
          localFacts[key] = { ...(localFacts[key] || {}), [k]: v };
        } else {
          keep[k] = v;
        }
      }
      serverFacts[key] = keep;
      continue;
    }
    serverFacts[key] = value;
  }
  return { serverFacts, localFacts };
}

// Alleen de servervelden, voor gebruik in de rekenkern van v1.1.
export const stripLocalFacts = (facts) => splitFacts(facts).serverFacts;
