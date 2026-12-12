// Presentatie van een uitslag: pure functies, zodat ze te testen zijn.
// Werkt zowel op een verse uitslag (computeResult) als op een opgeslagen
// uitslag (publicResult), waarin medische onderdelen zijn weggelaten.

export const STATUS_TEXT = {
  bevestigd: "Bevestigd",
  niet_gecontroleerd: "Niet gecontroleerd",
  onbekend: "Onbekend",
  niet_aanwezig: "Ontbreekt",
  niet_van_toepassing: "Niet van toepassing",
};

const UNIT = { liter: "liter", dagen: "dagen", laadbeurten: "laadbeurten", euro: "euro" };

const pct = (x) => `${(Math.round(x * 1000) / 10).toLocaleString("nl-NL")}%`;
export { pct };

export function fmt(value, unit) {
  if (value === null || value === undefined) return "onbekend";
  const n = Math.round(value * 10) / 10;
  if (unit === "euro") return `€${n.toLocaleString("nl-NL")}`;
  const one = { dagen: "dag", laadbeurten: "laadbeurt" };
  return `${n.toLocaleString("nl-NL")} ${(n === 1 && one[unit]) || UNIT[unit] || ""}`.trim();
}

// Belangrijkste tekorten: onderdelen met een bevestigd tekort, gesorteerd op
// hoeveel punten er te winnen zijn. Onzekere onderdelen staan apart.
export function topShortages(result, n = 3) {
  return (result.audit || [])
    .filter((a) => !a.redacted && (a.status === "bevestigd" || a.status === "niet_aanwezig") && a.coverageConfirmed < 1 && a.globalWeight > 0)
    .map((a) => ({
      item: a.item,
      label: a.label,
      text: shortageText(a),
      gainPoints: Math.round(100 * a.globalWeight * (1 - a.coverageConfirmed) * 10) / 10,
    }))
    .sort((x, y) => y.gainPoints - x.gainPoints)
    .slice(0, n);
}

export function shortageText(a) {
  if (a.need != null && a.available != null && a.unit) {
    return `${fmt(a.available, a.unit)} van de ${fmt(a.need, a.unit)} — nog ${fmt(a.shortage, a.unit)} nodig`;
  }
  if (a.status === "niet_aanwezig") return "Ontbreekt";
  return `Gedeeltelijk (${Math.round(a.coverageConfirmed * 100)}%)`;
}

// Berekeningstoelichting, gegroepeerd per categorie.
export function explanation(result) {
  const groups = {};
  for (const a of result.audit || []) {
    const cat = result.categories?.[a.category];
    if (!groups[a.category]) {
      groups[a.category] = {
        key: a.category,
        label: cat?.label || a.category,
        weight: cat?.weight ?? null,
        effectiveWeight: cat?.effectiveWeight ?? null,
        scoreConfirmed: cat?.scoreConfirmed ?? null,
        scorePossible: cat?.scorePossible ?? null,
        applicable: cat?.applicable !== false,
        rows: [],
      };
    }
    groups[a.category].rows.push(
      a.redacted
        ? { item: a.item, label: a.label, redacted: true, note: a.note }
        : {
            item: a.item,
            label: a.label,
            status: STATUS_TEXT[a.status] || a.status,
            need: a.need != null ? fmt(a.need, a.unit) : null,
            available: a.need != null ? fmt(a.available, a.unit) : null,
            shortage: a.shortage != null && a.shortage > 0 ? fmt(a.shortage, a.unit) : null,
            reserve: a.reserve != null && a.reserve > 0 ? fmt(a.reserve, a.unit) : null,
            notApplicable: a.status === "niet_van_toepassing",
            coverage: a.status === "niet_van_toepassing" ? null : `${Math.round(a.coverageConfirmed * 100)}%`,
            coveragePossible: a.coveragePossible > a.coverageConfirmed ? `${Math.round(a.coveragePossible * 100)}%` : null,
            weightInCategory: a.status === "niet_van_toepassing" ? null : pct(a.effectiveWeightInCategory),
            contribution: a.status === "niet_van_toepassing" ? null : (Math.round(a.contributionConfirmed * 10) / 10).toLocaleString("nl-NL"),
            guideline: a.guideline,
            dependencies: a.dependencies || [],
            notes: (a.notes || []).filter((x) => x !== "Niet beantwoord"),
          }
    );
  }
  return Object.values(groups);
}

// Controle: de bijdragen tellen op tot de (onafgeronde) bevestigde score.
export function contributionTotal(result) {
  return (result.audit || []).reduce((s, a) => s + (a.contributionConfirmed || 0), 0);
}
