import { computeResult, getModel } from "../../../lib/dq72";
import { EXAMPLES } from "../../../lib/dq72/examples";
import { localMedicalCheck } from "../../../lib/dq72/local-medical";
import PrintButton from "../../../components/PrintButton";
import { DISCLAIMER } from "../../../lib/dq72/disclaimer";

export const metadata = {
  title: "DQ-72 v1.1: Methodologie en scoringsmodel – Budget Noodpakket",
  description: "Volledige technische beschrijving van het DQ-72-model achter de 72-uurs voorbereidingsscore: formules, gewichten, grenzen, bronnen en beperkingen.",
};

const pct = (x, d = 0) => `${(Math.round(x * 100 * 10 ** d) / 10 ** d).toLocaleString("nl-NL")}%`;
const CHECKED = "12 december 2026";

const ORIGIN = {
  officieel: { label: "Officiële richtlijn", color: "#2e7d32" },
  afleiding: { label: "Rekenkundige afleiding", color: "#1f5f8b" },
  ontwerpkeuze: { label: "Eigen ontwerpkeuze", color: "#e07b00" },
  aanname: { label: "Niet gevalideerde aanname", color: "#c62828" },
};

function Origin({ kind }) {
  const o = ORIGIN[kind];
  return (
    <span style={{ display: "inline-block", fontSize: "0.75rem", fontWeight: 600, color: "#fff", background: o.color, borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap" }}>
      {o.label}
    </span>
  );
}

const table = { width: "100%", borderCollapse: "collapse", fontSize: "0.9rem", margin: "8px 0 16px" };
const cell = { borderBottom: "1px solid var(--line)", padding: "6px 8px", textAlign: "left", verticalAlign: "top" };
function T({ head, rows }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={table}>
        <thead><tr>{head.map((h) => <th key={h} style={{ ...cell, fontWeight: 700 }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={cell}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const CATEGORY_RATIONALE = {
  water_voedsel: "Drinkwater en voedsel zijn bij uitval van nutsvoorzieningen het meest direct bepalend voor gezondheid; daarom het hoogste gewicht.",
  energie: "Licht, warmte en een bruikbare telefoon bepalen veiligheid en comfort, maar zijn minder direct dan water.",
  communicatie: "Zonder stroom en internet is een ontvanger de belangrijkste bron van officiële informatie.",
  gezondheid: "EHBO en hygiëne. Medicijnen, medische hulpmiddelen en bijzondere voeding tellen sinds v1.1 niet meer mee; die worden in de lokale medische check beoordeeld.",
  geld: "Contant geld en documenten zijn nodig als pinnen niet werkt of bij evacuatie; minder direct dan water of warmte.",
  noodplan: "Afspraken en netwerk zijn belangrijk maar moeilijk te kwantificeren; daarom een bescheiden gewicht.",
};

export default function TechnischPage() {
  const m = getModel();
  const g = m.guidelines;
  const cr = m.criticalRules;
  const dc = m.designChoices;
  const examples = EXAMPLES.map((e) => ({ ...e, r: computeResult(e.facts) }));

  return (
    <article>
      <h1>DQ-72 v1.1: Methodologie en scoringsmodel</h1>
      <p className="small">
        Modelversie {m.modelVersion} · Publieksnaam: {m.publicName} · Bronnen geraadpleegd op {CHECKED}
      </p>
      <p><PrintButton /></p>

      <div className="card">
        <p style={{ margin: 0 }}>
          {DISCLAIMER}
        </p>
      </div>

      <p>
        Elke norm, grens en elk gewicht heeft een herkomstlabel: <Origin kind="officieel" /> <Origin kind="afleiding" />{" "}
        <Origin kind="ontwerpkeuze" /> <Origin kind="aanname" />. Alle getallen op deze pagina komen rechtstreeks uit de
        modelconfiguratie die ook de rekenkern gebruikt; de rekenvoorbeelden worden live berekend.
      </p>

      <h2>1. Doel van het model</h2>
      <p>
        Het model geeft een uitlegbare, reproduceerbare beoordeling van hoe goed een Nederlands huishouden voorbereid is
        op een noodsituatie van 72 uur zonder stroom, drinkwater of internet. Het beantwoordt: wat heeft dit huishouden
        nodig, wat is er beschikbaar en bruikbaar, welke essentiële voorzieningen ontbreken en wat zijn de belangrijkste
        verbeteracties.
      </p>

      <h2>2. Toepassingsgebied</h2>
      <p>
        Particuliere huishoudens in Nederland, thuis, gedurende de eerste 72 uur van een verstoring. Buiten het
        toepassingsgebied vallen evacuatie, langdurige crises, bedrijven en instellingen, en medische beoordeling. Het
        model is seizoensloos: warmte weegt altijd even zwaar mee, ook in de zomer.
      </p>

      <h2>3. Huishoudprofiel</h2>
      <p>
        Het profiel bevat: aantal volwassenen, kinderen van 0–2, 3–12 en 13 jaar en ouder, aantal huisdieren, woningtype,
        kookvoorziening, auto, aantal telefoons dat bruikbaar moet blijven, bijzondere voeding, en of iemand afhankelijk
        is van dagelijkse medicijnen of een medisch hulpmiddel op stroom. Er wordt niet naar diagnoses of
        medicijnnamen gevraagd: alleen de functionele afhankelijkheid is nodig. Sinds v1.1 blijven de antwoorden over
        medicijnen, medische hulpmiddelen en bijzondere voeding uitsluitend op het apparaat van de gebruiker: ze worden
        niet verstuurd, niet opgeslagen en tellen niet mee in de score (zie hoofdstuk 9).
      </p>

      <h2>4. Persoonlijke behoefteberekening</h2>
      <T
        head={["Onderdeel", "Behoefte voor 72 uur", "Herkomst", "Bron"]}
        rows={[
          ["Periode", `${g.periodDays.value} dagen (72 uur)`, <Origin kind="officieel" key="o" />, <a key="a" href={g.periodDays.url}>{g.periodDays.source}</a>],
          ["Drinkwater", `personen × ${g.drinkwaterLitersPerPersonPerDay.value} liter × ${g.periodDays.value} dagen`, <Origin kind="officieel" key="o" />, <a key="a" href={g.drinkwaterLitersPerPersonPerDay.url}>{g.drinkwaterLitersPerPersonPerDay.source}</a>],
          ["Contant geld", `€${g.cashPerAdult.value} per volwassene + €${g.cashPerChild.value} per kind`, <Origin kind="officieel" key="o" />, <a key="a" href={g.cashPerAdult.url}>{g.cashPerAdult.source}</a>],
          ["Voedsel, babyvoeding, huisdiervoorraad, medicijnen", `${g.periodDays.value} dagen voor iedereen; geen calorie- of portienorm`, <Origin kind="officieel" key="o" />, "Afgeleid van de periode van 72 uur"],
          ["Telefoon opladen", `telefoons × ${g.phoneChargesPerPhonePerDay.value} laadbeurt × ${g.periodDays.value} dagen`, <Origin kind="ontwerpkeuze" key="o" />, "Geen officiële norm beschikbaar"],
          ["Verlichting, warmte, hygiëne, sanitairwater, contacten, afspraken, noodspullen, netwerk", "Geen hoeveelheid; niveauschaal 0 / 0,5 / 1", <Origin kind="ontwerpkeuze" key="o" />, "Geen officiële hoeveelheidsnorm beschikbaar"],
        ]}
      />
      <p>Voorbeeld: 4 personen × 3 liter × 3 dagen = 36 liter <Origin kind="afleiding" />.</p>

      <h2>5. Dekkingsberekening</h2>
      <p>Voor kwantificeerbare onderdelen:</p>
      <pre style={{ background: "#fff", padding: 12, borderRadius: 8, overflowX: "auto" }}>{`Dekking (D) = min(1, beschikbaar / nodig)
Tekort      = max(0, nodig − beschikbaar)
Reserve     = max(0, beschikbaar − nodig)   (getoond, levert geen punten op)`}</pre>
      <p>
        Voorbeeld: 12 van 36 liter → dekking 33,3%, tekort 24 liter. Meer voorraad dan nodig levert geen extra punten op.
        Ordinale onderdelen gebruiken de niveauschaal {dc.ordinalLevels.value.join(" / ").replace(/\./g, ",")}: {dc.ordinalLevels.note.replace(/,5/g, ",5")} <Origin kind="ontwerpkeuze" />.
      </p>

      <h2>6. Bruikbaarheid</h2>
      <p>
        Een voorziening telt alleen als ze tijdens de noodsituatie bruikbaar is: E = D × U, waarbij U alleen 1 (bruikbaar en
        bevestigd) of 0 (onbruikbaar, onveilig, niet gecontroleerd of onbekend) kan zijn. Tussenwaarden voor U worden niet
        gebruikt, omdat zelfgerapporteerde antwoorden geen onderbouwd percentage opleveren <Origin kind="ontwerpkeuze" />.
        Voorbeelden: een lege powerbank (U = 0), gekookt voedsel zonder bevestigde kookvoorziening (telt niet in de
        bevestigde score), verwarmen met een barbecue binnen (U = 0 en kritiek signaal).
      </p>

      <h2>7. Betrouwbaarheid</h2>
      <T
        head={["Status", "Betekenis", "Bevestigde score", "Mogelijke score", "Telt als beoordeeld"]}
        rows={[
          ["Bevestigd", "Aanwezig en volgens de gebruiker werkend", "E", "E (+ mogelijke aanvulling)", "Ja"],
          ["Niet gecontroleerd", "Aanwezig, werking onbekend", "0", "D", "Nee"],
          ["Onbekend", "Gebruiker weet het niet", "0", "1", "Nee"],
          ["Ontbreekt / onbruikbaar", "Niet aanwezig, leeg of onveilig", "0", "0", "Ja"],
          ["Niet van toepassing", "Bijvoorbeeld geen medicijnen", "valt weg", "valt weg", "valt weg"],
        ]}
      />
      <p>
        Alle antwoorden zijn zelfgerapporteerd. &quot;Bevestigd&quot; betekent: door de gebruiker bevestigd, niet
        onafhankelijk geverifieerd.
      </p>

      <h2>8. Afhankelijkheden</h2>
      <T
        head={["Onderdeel", "Hangt af van", "Regel"]}
        rows={[
          ["Voedsel dat gekookt moet worden", "Kookvoorziening", "Telt alleen bevestigd met een bevestigde kookvoorziening"],
          ["Voedsel", "Babyvoeding, huisdiervoorraad", "Dekking = laagste van mensen, baby en huisdier"],
          ["Telefoon opladen", "Powerbank (lading), auto (brandstof, accu)", "Lading onbekend → niet gecontroleerd"],
          ["Autoradio", "Auto (brandstof, accu)", "Alleen bevestigd als de auto bevestigd bruikbaar is"],
          ["Drinkwater", "Andere dranken, zuivering", `Alleen in de mogelijke score, maximaal ${pct(dc.otherDrinksMaxShareOfWaterNeed.value)} van de behoefte`],
        ]}
      />
      <p>
        Regen-, vijver- en slootwater tellen nooit als drinkwater: volgens het RIVM is regenwater niet schoon genoeg om
        ongezuiverd te drinken. Kraanwater dat volgens het stappenplan van het drinkwaterbedrijf is bewaard, telt wel.
      </p>

      <h2>9. Kritieke tekorten</h2>
      <p>
        Signalen staan los van de score en worden altijd getoond. Met een KRITIEK-signaal uit de score is het label nooit
        &quot;Voorbereid&quot;. De medische signalen horen sinds v1.1 bij de lokale medische check (zie hieronder) en
        hebben geen invloed op score of label.
      </p>
      <T
        head={["Signaal", "KRITIEK als", "Herkomst grens"]}
        rows={[
          ["Drinkwater", `bevestigde dekking < ${pct(cr.drinkwaterCriticalBelow.value)}`, <Origin kind="ontwerpkeuze" key="o" />],
          ["Voedsel", `< ${cr.voedselCriticalBelowDays.value} dag bruikbaar voedsel`, <Origin kind="ontwerpkeuze" key="o" />],
          ["Babyvoeding", `< ${cr.babyFoodCriticalBelowDays.value} dagen`, <Origin kind="officieel" key="o" />],
          ["Dagelijkse medicijnen (lokale medische check)", `< ${cr.medicationCriticalBelowDays.value} dagen`, <Origin kind="officieel" key="o" />],
          ["Medisch hulpmiddel op stroom (lokale medische check)", "geen bruikbare energievoorziening", <Origin kind="ontwerpkeuze" key="o" />],
          ["Warmte", "onveilige methode (barbecue, terrasverwarmer, houtskool of veel kaarsen binnen)", "Veiligheidsregel (brandweer, RIVM)"],
          ["Onveilige noodoplossing", "ongezuiverd regen-, vijver- of slootwater als drinkwater; barbecue binnen om te koken", "Veiligheidsregel (RIVM)"],
        ]}
      />
      <h3>Lokale medische check (sinds v1.1)</h3>
      <p>
        Medicijnen, medische hulpmiddelen op stroom en bijzondere voeding (dieet of allergie) worden uitsluitend in de
        browser van de gebruiker beoordeeld, met de bestaande regels en teksten uit v1.0. De uitkomst staat bij de
        uitslag in een apart blok &quot;Medische check&quot; en wordt niet verstuurd, niet opgeslagen en niet in de pdf
        of e-mail opgenomen. Een kritiek medisch aandachtspunt staat daar altijd zichtbaar, ook bij een hoge score.
      </p>
      <p>
        Daarnaast: AANDACHTSPUNT (bijvoorbeeld minder dan 3 dagen huisdiervoorraad) en NIET VASTGESTELD (onvoldoende
        informatie). De grenzen zijn voorlopige ontwerpkeuzes; ze signaleren en voorspellen niets.
      </p>

      <h2>10. Categoriegewichten</h2>
      <T
        head={["Categorie", "Gewicht", "Onderbouwing", "Herkomst"]}
        rows={Object.entries(m.categories).map(([k, c]) => [c.label, pct(c.weight), CATEGORY_RATIONALE[k], <Origin kind="ontwerpkeuze" key="o" />])}
      />

      <h2>11. Onderdeelgewichten</h2>
      <T
        head={["Onderdeel", "Categorie", "Gewicht binnen categorie", "Gewicht in totaal", "Meettype"]}
        rows={Object.entries(m.items).map(([, i]) => [i.label, m.categories[i.category].label, pct(i.weight), pct(i.weight * m.categories[i.category].weight, 1), i.type])}
      />
      <p>
        Voedselbereiding is geen apart onderdeel maar een voorwaarde voor voedsel dat gekookt moet worden (besluit van 12
        december 2026). Alle gewichten zijn <Origin kind="ontwerpkeuze" />; dat ze het relatieve belang goed weergeven is
        een <Origin kind="aanname" />.
      </p>

      <h2>12. Formules</h2>
      <pre style={{ background: "#fff", padding: 12, borderRadius: 8, overflowX: "auto" }}>{`Categoriescore_c = 100 × Σ (w_i / Σ w_j van toepassing) × E_i
Totaal (bevestigd) = Σ (W_c / Σ W van toepassing) × Categoriescore_c
Totaal (mogelijk)  = idem, met de mogelijke dekking per onderdeel
Volledigheid       = Σ gewicht van onderdelen met status 'bevestigd' of 'ontbreekt'
Afronding          = half naar boven, na afronding op 6 decimalen`}</pre>

      <h2>13. Rekenvoorbeelden</h2>
      {examples.map(({ key, title, description, r, facts }) => (
        <div key={key} className="card">
          <h3 style={{ marginTop: 0 }}>{title}</h3>
          <p>{description}</p>
          <p>
            <strong>Bevestigde score: {r.scoreConfirmed}</strong> · mogelijk {r.scorePossible} · volledigheid {pct(r.completeness, 1)} · label {r.label.label}
            {r.criticalCount > 0 ? ` · ${r.criticalCount} kritiek tekort` : ""}
            {localMedicalCheck(facts).criticalCount > 0 ? ` · lokale medische check: ${localMedicalCheck(facts).criticalCount} kritiek aandachtspunt` : ""}
          </p>
          <T
            head={["Categorie", "Bevestigd", "Mogelijk"]}
            rows={Object.values(r.categories).filter((c) => c.applicable).map((c) => [c.label, c.scoreConfirmed, c.scorePossible])}
          />
          {r.flags.length > 0 && <p className="small">Signalen: {r.flags.map((f) => `${f.level} – ${f.rule}`).join("; ")}</p>}
        </div>
      ))}

      <h2>14. Onbekende antwoorden</h2>
      <p>
        &quot;Weet ik niet&quot; is niet hetzelfde als &quot;niet aanwezig&quot;. Een onbekend onderdeel telt 0 in de
        bevestigde score, 1 in de mogelijke score, en niet mee in de volledigheid. Zo levert onzekerheid nooit een hogere
        bevestigde score op dan een bekend antwoord, en ziet de gebruiker hoeveel er te winnen is door te controleren.
        Bij kennisvragen (meterkast, officiële kanalen) bestaat geen &quot;onbekend&quot;: wie het niet weet, weet het
        niet. Onder een volledigheid van {pct(dc.provisionalBelowCompleteness.value)} heet de score
        &quot;voorlopig&quot; <Origin kind="ontwerpkeuze" />.
      </p>

      <h2>15. Niet-toepasselijke onderdelen</h2>
      <p>
        Onderdelen die niet op het huishouden van toepassing zijn (bijvoorbeeld geen telefoon die bruikbaar moet
        blijven) vallen weg. Hun gewicht wordt naar verhouding verdeeld over de andere onderdelen in dezelfde categorie.
        Zo levert &quot;niet van toepassing&quot; geen strafpunten en geen bonuspunten op.
      </p>

      <h2>16. Volledigheid van de beoordeling</h2>
      <p>
        De volledigheid is het gewicht van de onderdelen waarvoor voldoende informatie is (status bevestigd of
        ontbreekt), als percentage van het totale gewicht. Dit is geen verificatiegraad: alle antwoorden zijn
        zelfgerapporteerd. Onzekere onderdelen kan de gebruiker later aanvullen.
      </p>

      <h2>17. Scenarioanalyse</h2>
      <p>
        Een aanvullende analyse voor 72 uur zonder stroom, zonder drinkwater, zonder internet en mobiel netwerk, en
        zonder meerdere voorzieningen tegelijk volgt in een volgende versie. Die gebruikt dezelfde feiten als de score,
        introduceert geen aparte scenarioscores en telt geen voorziening dubbel.
      </p>

      <h2>18. Beperkingen</h2>
      <ul>
        <li>Alle antwoorden zijn zelfgerapporteerd en niet onafhankelijk gecontroleerd.</li>
        <li>Gewichten en grenzen zijn ontwerpkeuzes en niet empirisch gevalideerd.</li>
        <li>Het model is seizoensloos en houdt geen rekening met regionale risico&apos;s.</li>
        <li>Ordinale onderdelen gebruiken een grove schaal (0 / 0,5 / 1).</li>
        <li>Voedsel wordt in dagen gemeten, zonder calorienorm; kwaliteit en houdbaarheid worden niet gecontroleerd.</li>
        <li>Batterijen voor radio en verlichting worden per onderdeel beoordeeld, niet als gedeelde voorraad.</li>
        <li>Medische omstandigheden tellen sinds v1.1 niet mee in de score. Een hoge score zegt dus niets over medische voorbereiding; daarvoor is de lokale medische check.</li>
        <li>De lokale medische check wordt niet bewaard. Na het sluiten van de pagina is die niet opnieuw op te vragen.</li>
        <li>Bewaarde v1.0-uitslagen met een medische afhankelijkheid zijn niet volledig na te rekenen, omdat medische gegevens ook toen niet werden opgeslagen.</li>
        <li>De score is geen medisch advies en geen garantie voor veiligheid.</li>
      </ul>

      <h2>19. Bronnen</h2>
      <p className="small">Alle bronnen geraadpleegd op {CHECKED}.</p>
      <ul>
        <li><a href={g.drinkwaterLitersPerPersonPerDay.url}>Rijksoverheid – Wat zit er in een noodpakket?</a> (drinkwater 3 liter per persoon per dag)</li>
        <li><a href={g.cashPerAdult.url}>Rijksoverheid – Wat zit er in een noodpakket? (contant geld)</a> (€70 per volwassene, €30 per kind, &quot;dit bedrag is een advies&quot;)</li>
        <li><a href={g.periodDays.url}>Informatieboekje &apos;Bereid je voor op een noodsituatie&apos;</a> (72 uur, inhoud noodpakket)</li>
        <li><a href="https://www.vrmwb.nl/wees-voorbereid/denk-vooruit/vraag-en-antwoord-eerste-72-uur">Veiligheidsregio Midden- en West-Brabant – Vraag en antwoord eerste 72 uur</a> (eigen situatie: babyvoeding, medicijnen)</li>
        <li><a href="https://wmd.nl/wp-content/uploads/2026/08/Stappenplan-Kraanwater-bewaren-noodpakket-met-WMD-logo.pdf">WMD – Stappenplan kraanwater bewaren voor het noodpakket</a></li>
        <li><a href="https://www.rivm.nl/nieuws/regenwater-nog-geen-duurzame-bron-voor-drinkwater">RIVM – Regenwater nog geen duurzame bron voor drinkwater</a></li>
        <li><a href="https://www.rivm.nl/ggd-richtlijn-mmk-koolmonoxide/voorlichting-koolmonoxide/risicos-verbrandingstoestellen">RIVM – Risico&apos;s verbrandingstoestellen (koolmonoxide)</a></li>
        <li><a href="https://nos.nl/l/2446168">NOS – Brandweer waarschuwt voor alternatieve verwarmingstrucs</a></li>
        <li><a href="https://www.rijksoverheid.nl/themas/overheid-en-democratie/media-en-publieke-omroep/regionale-publieke-omroepen">Rijksoverheid – Regionale publieke omroepen</a> (rampenzender)</li>
      </ul>

      <h2>20. Versiebeheer</h2>
      <p>
        Elke wijziging aan gewichten, grenzen of richtlijnen levert een nieuwe modelversie op. Oude versies blijven in de
        code bewaard; een opgeslagen uitslag wordt altijd met zijn eigen versie getoond en uitgelegd, en wordt niet
        stilzwijgend herberekend.
      </p>
      <T
        head={["Versie", "Datum", "Wijziging"]}
        rows={[
          ["DQ-72 v1.0", "12 december 2026", "Eerste versie. Vervangt de puntentelling en urenschatting van de scan v0.1."],
          ["DQ-72 v1.1", "13 december 2026", "Medicijnen en hulpmiddelen (gewicht 0,50 binnen Gezondheid en hygiëne) tellen niet meer mee; EHBO en Hygiëne gaan van 0,25 naar 0,50. De powerbankregel voor medische hulpmiddelen en de begrenzing van het label door medische signalen vervallen. Reden: privacy. Medische en dieetgegevens worden alleen nog lokaal beoordeeld."],
        ]}
      />

      <p>
        <strong>Oude scores.</strong> Uitslagen die met v1.0 zijn berekend, blijven v1.0-uitslagen: ze worden met hun eigen
        versie getoond en niet herberekend. Voor huishoudens zonder medische afhankelijkheid geven v1.0 en v1.1 dezelfde
        score, omdat het medische onderdeel dan al niet van toepassing was. Voor huishoudens met een medische
        afhankelijkheid kan de score verschillen; vergelijk een v1.0- en v1.1-score daarom niet één op één.
      </p>

      <h2>21. Validatiestatus</h2>
      <p>
        <strong>Niet gevalideerd.</strong> Het model is gebaseerd op officiële voorbereidingsrichtlijnen en eigen
        ontwerpkeuzes, en is niet empirisch getoetst. Geautomatiseerde tests controleren dat de berekening consistent,
        reproduceerbaar en monotoon is, maar niet dat de score de werkelijke zelfredzaamheid voorspelt. Geplande
        stappen: beoordeling door deskundigen (veiligheidsregio, GGD, brandweer), vergelijking van uitkomsten met
        controlevragen na voldoende scans, en publicatie van een gevoeligheidsanalyse van de gewichten.
      </p>

      <p><a href="/methode">← Terug naar de korte uitleg</a> · <a href="/scan">Doe de scan</a></p>
    </article>
  );
}
