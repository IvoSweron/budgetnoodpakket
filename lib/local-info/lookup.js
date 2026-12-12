// Postcode (4 cijfers) → gemeente, provincie, veiligheidsregio en rampenzender.
// Alleen officiële, gratis diensten (PDOK). De postcode wordt niet opgeslagen.

import { OMROEPEN, findRegion, SOURCES } from "./data";

export const PC4_RE = /^[1-9][0-9]{3}$/;

const LOCATIESERVER = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free";
const REGIO_API = "https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1/collections/veiligheidsregio_gegeneraliseerd/items";

export function parsePoint(wkt) {
  const m = /POINT\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/.exec(wkt || "");
  return m ? { lon: Number(m[1]), lat: Number(m[2]) } : null;
}

export async function lookupPostcode(pc4, { fetchImpl = fetch } = {}) {
  if (!PC4_RE.test(String(pc4))) return { ok: false, reason: "ongeldige_postcode" };

  // 1. Postcode → plaats en coördinaat
  const q = new URLSearchParams({ q: `postcode:${pc4}*`, fq: "type:postcode", rows: "1", fl: "gemeentenaam,provincienaam,woonplaatsnaam,centroide_ll" });
  let doc;
  try {
    const res = await fetchImpl(`${LOCATIESERVER}?${q}`, { headers: { Accept: "application/json" } });
    if (!res.ok) return { ok: false, reason: "dienst_niet_bereikbaar" };
    doc = (await res.json())?.response?.docs?.[0];
  } catch {
    return { ok: false, reason: "dienst_niet_bereikbaar" };
  }
  if (!doc) return { ok: false, reason: "postcode_niet_gevonden" };
  const point = parsePoint(doc.centroide_ll);

  // 2. Coördinaat → veiligheidsregio. Alle jaren opvragen en de nieuwste
  //    indeling kiezen: het lopende jaar staat er vaak nog niet in.
  let region = null, regionName = null, regionYear = null;
  if (point) {
    const d = 0.0005;
    const bbox = [point.lon - d, point.lat - d, point.lon + d, point.lat + d].join(",");
    try {
      const res = await fetchImpl(`${REGIO_API}?f=json&bbox=${bbox}&limit=50`, { headers: { Accept: "application/geo+json" } });
      if (res.ok) {
        const features = (await res.json())?.features || [];
        const latest = features.reduce((best, f) => (!best || (f.properties?.jaarcode ?? 0) > (best.properties?.jaarcode ?? 0) ? f : best), null);
        if (latest) {
          regionName = latest.properties?.statnaam ?? null;
          regionYear = latest.properties?.jaarcode ?? null;
          region = findRegion(regionName, latest.properties?.statcode);
        }
      }
    } catch {
      // val terug op alleen gemeente en provincie
    }
  }

  const omroep = region ? OMROEPEN[region.omroep] : null;
  return {
    ok: true,
    postcode: String(pc4),
    gemeente: doc.gemeentenaam ?? null,
    woonplaats: doc.woonplaatsnaam ?? null,
    provincie: doc.provincienaam ?? null,
    veiligheidsregio: region?.name ?? regionName ?? null,
    indelingsjaar: regionYear,
    rampenzender: omroep ? { name: omroep.name, fm: omroep.fm } : null,
    sources: [SOURCES.postcode, SOURCES.regio, SOURCES.frequenties],
  };
}
