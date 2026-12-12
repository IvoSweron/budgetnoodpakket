// Homepage. Teksten volgen de opdracht "Vernieuw de homepage" (december 2026).
// Het persoonlijke verhaal staat er letterlijk; niet aanpassen zonder toestemming.
// Het betaalde noodplan bestaat nog niet en staat daarom als "Binnenkort beschikbaar".

export const metadata = {
  title: "Budget Noodpakket – Hoe goed ben jij voorbereid?",
  description:
    "Doe de gratis zelfredzaamheidsscan en ontdek hoe goed jouw huishouden is voorbereid op stroomuitval, wateruitval of internetstoring. Voorbereid zijn hoeft niet duur te zijn.",
};

const BRON_56 = {
  url: "https://www.rijksoverheid.nl/actueel/nieuws/2026/04/13/steeds-meer-nederlanders-bereiden-zich-voor-op-noodsituatie-door-denk-vooruit",
  label: "Rijksoverheid, Denk vooruit, 13 april 2026",
  checked: "12 december 2026",
};

const Icon = ({ d }) => (
  <svg className="home-icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {d.map((p) => <path key={p} d={p} />)}
  </svg>
);
const ICONS = {
  nodig: ["M9 11l3 3 8-8", "M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"],
  al: ["M3 9l9-6 9 6v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z", "M9 21v-7h6v7"],
  ontbreekt: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M21 21l-5-5", "M11 8v3", "M11 14h.01"],
  kost: ["M18 7a6 6 0 1 0 0 10", "M5 10.5h9", "M5 13.5h9"],
};

function Check({ children }) {
  return <li><span className="home-check" aria-hidden="true">✓</span>{children}</li>;
}

export default function Home() {
  return (
    <div className="home">
      {/* 1. Introductie */}
      <section className="home-hero">
        <h1>Hoe goed ben jij voorbereid als het onverwachte gebeurt?</h1>
        <p className="home-lead">Een langdurige stroomstoring, geen water uit de kraan of tijdelijk geen internet.</p>
        <p>
          De kans lijkt misschien klein, maar weet jij hoe goed jouw huishouden daarop is voorbereid?
          Met onze gratis zelfredzaamheidsscan ontdek je wat je al goed hebt geregeld en waar je nog tekortkomt.
        </p>
        <p className="home-strong">Goed voorbereid zijn hoeft niet duur te zijn. Het begint met inzicht.</p>
        <a href="/scan" className="btn home-cta">Start de gratis zelfredzaamheidsscan</a>
        <ul className="home-benefits">
          <Check>Ontdek jouw voorbereidingsscore.</Check>
          <Check>Zie waar je belangrijkste aandachtspunten liggen.</Check>
          <Check>Ontvang praktische verbeteradviezen.</Check>
        </ul>
        <p className="small">Geen account nodig.</p>
      </section>

      {/* 2. Urgentie */}
      <section className="home-section">
        <h2>Meer dan de helft van Nederland heeft nog geen noodpakket</h2>
        <div className="home-stat card">
          <div className="home-stat-number">56%</div>
          <p className="home-stat-text">heeft nog geen noodpakket</p>
          <p className="small home-stat-source">
            Bron: <a href={BRON_56.url} target="_blank" rel="noopener noreferrer">{BRON_56.label}</a>.
            {" "}Gecontroleerd op {BRON_56.checked}.
          </p>
        </div>
        <p>
          Volgens onderzoek dat de Rijksoverheid in april 2026 publiceerde, heeft 44% van de Nederlanders een
          noodpakket. Dat betekent dat 56% aangeeft er geen te hebben.
        </p>
        <p>De overheid adviseert om voorbereid te zijn op de eerste 72 uur van een noodsituatie.</p>
        <p>Voorbereid zijn is meer dan een noodpakket kopen. Het gaat om vragen als:</p>
        <ul className="home-questions">
          <li>Heb je voldoende drinkwater voor iedereen?</li>
          <li>Kun je eten bereiden zonder elektriciteit?</li>
          <li>Hoe ontvang je informatie zonder internet?</li>
          <li>Weet je wat je moet doen als voorzieningen uitvallen?</li>
        </ul>
        <p className="home-strong">Je hoeft niet van het ergste uit te gaan om er toch op voorbereid te zijn.</p>
      </section>

      {/* 3. Persoonlijk verhaal */}
      <section className="home-section" id="ontstaan">
        <h2>Hoe Budget Noodpakket is ontstaan</h2>
        <div className="home-story">
          <p>
            Ik wilde goed voorbereid zijn. Niet omdat ik verwacht dat er iets ernstigs gebeurt, want die kans acht
            ik klein. Maar mocht het toch gebeuren, dan wil ik niet achteraf denken: had ik maar...
          </p>
          <p>
            Toen ik ging kijken hoe goed ik voorbereid was, ontdekte ik dat ik sommige zaken al prima geregeld had,
            maar dat er ook dingen ontbraken.
          </p>
          <p>
            Zo ontstond Budget Noodpakket: een eenvoudige manier om te ontdekken wat je al hebt, wat je nog mist en
            hoe je dat betaalbaar kunt aanvullen.
          </p>
          <p className="home-story-last">
            Want je hoeft niet van het ergste uit te gaan om er toch op voorbereid te zijn.
          </p>
        </div>
      </section>

      {/* 4. Hoe werkt het */}
      <section className="home-section">
        <h2>In drie stappen beter voorbereid</h2>
        <ol className="home-steps">
          <li className="card">
            <h3>Vertel iets over jouw huishouden</h3>
            <p>
              Hoeveel volwassenen, kinderen en huisdieren zijn er? De scan gebruikt deze informatie om te bepalen
              welke voorzieningen voor jouw huishouden belangrijk zijn.
            </p>
          </li>
          <li className="card">
            <h3>Ontdek hoe goed je bent voorbereid</h3>
            <p>Beantwoord eenvoudige vragen over:</p>
            <ul className="home-tags">
              {["Water", "Voedsel", "Energie", "Gezondheid", "Communicatie", "Geld en documenten", "Noodplanning"].map((t) => <li key={t}>{t}</li>)}
            </ul>
            <p>De vernieuwde scan stelt alleen extra vragen wanneer dat nodig is.</p>
          </li>
          <li className="card">
            <h3>Ontvang jouw resultaat</h3>
            <p>Ontdek hoe goed je bent voorbereid en welke onderdelen aandacht verdienen.</p>
            <p className="small">
              Wil je precies weten wat je nog nodig hebt en wat dat kost? Daarvoor komt er een uitgebreid
              persoonlijk 72-uurs noodplan. <span className="home-badge">Binnenkort beschikbaar</span>
            </p>
          </li>
        </ol>
        <a href="/scan" className="btn">Start de gratis scan</a>
      </section>

      {/* 5. Gratis versus betaald */}
      <section className="home-section" id="noodplan">
        <h2>Gratis beginnen, verdiepen als je wilt</h2>
        <div className="home-wide home-plans">
          <div className="card home-plan">
            <h3>Gratis zelfredzaamheidsscan</h3>
            <p className="home-price">€0</p>
            <p>Ontdek hoe goed jouw huishouden is voorbereid.</p>
            <ul className="home-list">
              <Check>Persoonlijke voorbereidingsscore.</Check>
              <Check>Scores per onderdeel.</Check>
              <Check>Drie belangrijkste aandachtspunten.</Check>
              <Check>Algemene verbeteradviezen.</Check>
              <Check>Praktische gratis tips.</Check>
              <Check>Uitleg over de berekening.</Check>
            </ul>
            <a href="/scan" className="btn btn-block">Start gratis</a>
          </div>
          <div className="card home-plan home-plan-soon">
            <span className="home-badge">Binnenkort beschikbaar</span>
            <h3>Jouw persoonlijke 72-uurs noodplan</h3>
            <p className="home-price">€4,95 <span className="home-price-note">eenmalig</span></p>
            <p>Ontdek precies wat jouw huishouden nog nodig heeft om beter voorbereid te zijn.</p>
            <ul className="home-list">
              <Check>Uitgebreide persoonlijke analyse.</Check>
              <Check>Concrete hoeveelheden die ontbreken.</Check>
              <Check>Persoonlijke boodschappenlijst.</Check>
              <Check>Geschatte kosten om tekorten aan te vullen.</Check>
              <Check>Budgetvriendelijke alternatieven.</Check>
              <Check>Gratis verbeteracties.</Check>
              <Check>Persoonlijk stappenplan.</Check>
              <Check>Lokale noodinformatie op basis van postcode.</Check>
              <Check>Belangrijke telefoonnummers.</Check>
              <Check>Officiële informatiekanalen.</Check>
              <Check>Printbaar PDF-rapport.</Check>
            </ul>
            <p className="small">
              Noodnummers, officiële informatiekanalen en lokale noodinformatie krijg je nu al gratis bij de scan.
              Essentiële veiligheidsinformatie blijft altijd gratis.
            </p>
            <span className="btn btn-secondary btn-block home-btn-disabled" aria-disabled="true">Binnenkort beschikbaar</span>
            <p className="small">Eenmalige betaling. Geen abonnement.</p>
          </div>
        </div>
      </section>

      {/* 6. Wat maakt het anders */}
      <section className="home-section">
        <h2>Niet meer kopen dan nodig. Wel beter voorbereid.</h2>
        <p>Veel noodpakketten bestaan uit standaardproducten. Maar ieder huishouden is anders.</p>
        <p>
          Een alleenstaande heeft andere behoeften dan een gezin met kinderen. En wie al veel spullen in huis heeft,
          hoeft die natuurlijk niet opnieuw te kopen.
        </p>
        <p>Daarom kijken wij eerst naar jouw persoonlijke situatie.</p>
        <div className="home-wide home-pillars">
          {[
            ["nodig", "Wat heb je nodig?", "We bepalen welke voorzieningen belangrijk zijn voor jouw huishouden."],
            ["al", "Wat heb je al?", "We kijken naar wat je daadwerkelijk kunt gebruiken."],
            ["ontbreekt", "Wat ontbreekt?", "We brengen je belangrijkste tekorten in kaart."],
            ["kost", "Wat kost het?", "We helpen je zoeken naar betaalbare oplossingen, zonder onnodige aankopen."],
          ].map(([k, t, d]) => (
            <div key={k} className="card home-pillar">
              <Icon d={ICONS[k]} />
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Transparante berekening */}
      <section className="home-section">
        <h2>Hoe berekenen wij jouw score?</h2>
        <p>
          Wij vinden het belangrijk dat je begrijpt hoe jouw voorbereidingsscore tot stand komt. Daarom kijken we
          naar vier onderdelen:
        </p>
        <ol className="home-calc">
          <li><strong>Persoonlijke behoefte:</strong> wat heeft jouw huishouden nodig?</li>
          <li><strong>Beschikbaarheid:</strong> wat heb je daadwerkelijk in huis?</li>
          <li><strong>Bruikbaarheid:</strong> kun je deze voorzieningen tijdens een storing gebruiken?</li>
          <li><strong>Kritieke tekorten:</strong> ontbreken er essentiële voorzieningen?</li>
        </ol>
        <p>
          De score geeft inzicht in de mate van voorbereiding. Het is geen garantie voor veiligheid en geen
          voorspelling van hoelang je daadwerkelijk kunt overleven.
        </p>
        <p className="small">
          De berekeningsmethode is gebaseerd op officiële voorbereidingsrichtlijnen en een eigen beoordelingsmodel.
          De gebruikte gewichten en scoregrenzen zijn ontwerpkeuzes en nog niet wetenschappelijk gevalideerd.
        </p>
        <a href="/methode" className="btn btn-secondary">Bekijk onze berekeningsmethode</a>
      </section>

      {/* 8. Afsluitende oproep */}
      <section className="home-section home-final card">
        <h2>Weet jij hoe goed jouw huishouden is voorbereid?</h2>
        <p>Misschien heb je al veel geregeld. Misschien ontbreken er nog een paar belangrijke dingen.</p>
        <p>Je hoeft niet meteen een duur noodpakket aan te schaffen. Begin gewoon met ontdekken waar je staat.</p>
        <a href="/scan" className="btn home-cta">Start de gratis zelfredzaamheidsscan</a>
        <p className="home-strong">Voorbereid zijn begint met inzicht, niet met kopen.</p>
      </section>
    </div>
  );
}
