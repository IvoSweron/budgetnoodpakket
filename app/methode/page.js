import { computeResult, getModel } from "../../lib/dq72";
import { EXAMPLES } from "../../lib/dq72/examples";
import { DISCLAIMER } from "../../lib/dq72/disclaimer";

export const metadata = {
  title: "Zo berekenen we je score – Budget Noodpakket",
  description: "Uitleg over de 72-uurs voorbereidingsscore: wat we meten, hoe we rekenen, wat officiële richtlijnen zijn en wat eigen keuzes.",
};

const pct = (x) => `${Math.round(x * 100)}%`;
// Eerste letter klein, behalve bij afkortingen zoals EHBO.
const lower = (t) => (t.length > 1 && t[1] === t[1].toUpperCase() && /[A-Z]/.test(t[1]) ? t : t[0].toLowerCase() + t.slice(1));

export default function MethodePage() {
  const model = getModel();
  const g = model.guidelines;
  const ex = EXAMPLES.find((e) => e.key === "gezin");
  const r = computeResult(ex.facts);
  const water = r.audit.find((a) => a.item === "drinkwater");

  return (
    <article>
      <h1>Zo berekenen we je score</h1>
      <p>
        De 72-uurs voorbereidingsscore laat zien hoe goed jouw huishouden voorbereid is om 72 uur zonder stroom,
        drinkwater of internet te kunnen. De score loopt van 0 tot 100. Hieronder lees je wat we meten, hoe we
        rekenen en waar de grenzen van de score liggen.
      </p>

      <h2>Waarom 72 uur?</h2>
      <p>
        De Rijksoverheid adviseert om je voor te bereiden op de eerste 72 uur van een noodsituatie. In die periode moet je
        er rekening mee houden dat je zelf voor je huishouden zorgt. 72 uur is dus de periode waarop we je voorbereiding beoordelen. De score
        voorspelt níet hoe lang je het zou volhouden.
      </p>

      <h2>Wat meten we?</h2>
      <p>We kijken naar {Object.keys(model.items).length} onderdelen in 6 categorieën:</p>
      <ul>
        {Object.entries(model.categories).map(([k, c]) => (
          <li key={k}>
            <strong>{c.label}</strong> ({pct(c.weight)} van de score):{" "}
            {Object.values(model.items).filter((i) => i.category === k).map((i) => lower(i.label)).join(", ")}
          </li>
        ))}
      </ul>

      <h2>Hoe rekenen we?</h2>
      <ol>
        <li>
          <strong>Wat heeft jouw huishouden nodig?</strong> Bijvoorbeeld {g.drinkwaterLitersPerPersonPerDay.value} liter
          drinkwater per persoon per dag en €{g.cashPerAdult.value} contant per volwassene en €{g.cashPerChild.value} per
          kind. Dat zijn adviezen van de Rijksoverheid.
        </li>
        <li><strong>Wat is er?</strong> Dat vertel je zelf in de scan.</li>
        <li>
          <strong>Is het bruikbaar?</strong> Een lege powerbank of een brander zonder brandstof telt niet. Eten dat je
          moet koken telt alleen als je ook kunt koken.
        </li>
        <li>
          <strong>Hoeveel punten?</strong> Per onderdeel krijg je een percentage (hoeveel van wat nodig is, er is).
          Die percentages tellen we op met vaste gewichten.
        </li>
      </ol>
      <p>
        <strong>Voorbeeld.</strong> {ex.description} Dit gezin heeft {water.need} liter drinkwater nodig en heeft er{" "}
        {water.available}. De dekking is dus {pct(water.coverageConfirmed)}. Over alle onderdelen samen is de
        bevestigde score <strong>{r.scoreConfirmed}</strong>, met een bereik tot {r.scorePossible} en een volledigheid
        van {pct(r.completeness)}.
      </p>

      <h2>Waarom soms een bereik?</h2>
      <p>
        Weet je iets niet zeker, of heb je iets niet gecontroleerd? Dan tellen we het niet mee in je score, maar wel in
        het bereik. Je ziet dan bijvoorbeeld &quot;{r.scoreConfirmed}, kan oplopen tot {r.scorePossible}&quot;. Zo doen we niet alsof iets zeker is als
        het dat niet is. Controleer je het later, dan stijgt je score. De <strong>volledigheid</strong> laat zien
        voor hoeveel van de score we genoeg informatie hebben. Onder{" "}
        {pct(model.designChoices.provisionalBelowCompleteness.value)} noemen we de score voorlopig.
      </p>

      <h2>Kritieke tekorten</h2>
      <p>
        Sommige tekorten zijn zo belangrijk dat ze niet mogen verdwijnen achter een hoge score. Bijvoorbeeld minder dan
        de helft van het geadviseerde drinkwater, te weinig eten of een onveilige manier van verwarmen. Die zie je altijd
        bovenaan, gratis, met een eerste actie.
      </p>

      <h2>De medische check</h2>
      <p>
        Medicijnen, medische hulpmiddelen op stroom en bijzondere voeding (dieet of allergie) tellen niet mee in de
        voorbereidingsscore. Je beantwoordt die vragen wel, maar ze worden alleen op je eigen apparaat beoordeeld, in een
        aparte medische check bij je uitslag. Een kritiek medisch aandachtspunt, zoals minder dan 3 dagen dagelijkse
        medicijnen of een medisch hulpmiddel zonder energievoorziening, zie je daar altijd duidelijk, ook als je score
        hoog is. Deze antwoorden worden niet verstuurd, niet opgeslagen en niet in de pdf of e-mail opgenomen. Sluit je
        de pagina, dan zijn ze weg en kunnen ze niet opnieuw worden opgevraagd.
      </p>

      <h2>Wat zijn officiële richtlijnen en wat zijn onze keuzes?</h2>
      <p>
        De hoeveelheden water en contant geld en de periode van 72 uur komen van de Rijksoverheid. De gewichten van de
        onderdelen, de grenzen voor kritieke tekorten en de schaal voor onderdelen zonder vaste hoeveelheid (zoals
        verlichting) zijn onze eigen ontwerpkeuzes. Die zijn nog niet wetenschappelijk getoetst. In de{" "}
        <a href="/methode/technisch">technische methodologie</a> staat bij elke regel waar hij vandaan komt.
      </p>

      <h2>Wat de score niet is</h2>
      <ul>
        <li>Geen garantie dat je veilig bent in een noodsituatie.</li>
        <li>Geen onafhankelijke controle: de score is gebaseerd op je eigen antwoorden.</li>
        <li>Geen medisch advies. Bespreek medicijnen en hulpmiddelen met je apotheek, arts of leverancier.</li>
        <li>Niet beïnvloed door verkoop: prijzen en producten hebben geen invloed op je score.</li>
      </ul>

      <h2>Privacy</h2>
      <p>
        Antwoorden over medicijnen, medische hulpmiddelen en bijzondere voeding verlaten je apparaat niet. Lees meer
        in onze <a href="/privacy">privacyverklaring</a>.
      </p>

      <div className="card">
        <p style={{ margin: 0 }}>
          <strong>Verantwoording.</strong> {DISCLAIMER}
        </p>
      </div>

      <p><a href="/scan" className="btn btn-block">Doe de gratis scan</a></p>
      <p className="small">Model: {model.modelVersion}. <a href="/methode/technisch">Lees de volledige technische methodologie</a>.</p>
    </article>
  );
}
