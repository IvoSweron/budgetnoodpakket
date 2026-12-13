// Privacyverklaring. Beschrijft wat de site technisch werkelijk doet
// (vanaf DQ-72 v1.1, PR #11). Bij elke wijziging aan gegevensverwerking:
// deze pagina bijwerken en versie en datum verhogen.
//
// De e-mailaanbieder volgt de instelling EMAIL_PROVIDER (bij het bouwen van
// de site), zodat alleen de aanbieder wordt genoemd die echt wordt gebruikt.

export const metadata = {
  title: "Privacyverklaring – Budget Noodpakket",
  description: "Welke gegevens Budget Noodpakket verwerkt, waarom, waar, hoe lang en wat je rechten zijn.",
};

const VERSIE = "1.1";
const DATUM = "13 december 2026";
const EMAIL = "info@budgetnoodpakket.nl";

const PROVIDERS = {
  resend: {
    name: "Resend",
    text: "verstuurt de pdf per e-mail, vanuit de EU-regio (Ierland). Resend is een Amerikaans bedrijf en is gecertificeerd onder het EU-VS Data Privacy Framework. Resend bewaart verzendgegevens, zoals je e-mailadres en het tijdstip, volgens zijn eigen bewaartermijnen.",
  },
  ahasend: {
    name: "AhaSend",
    text: "verstuurt de pdf per e-mail. AhaSend B.V. bewaart berichtgegevens in de EU. Verzendgegevens, zoals je e-mailadres en het tijdstip, worden daar maximaal 7 dagen bewaard.",
  },
};

export default function PrivacyPage() {
  const provider = PROVIDERS[(process.env.EMAIL_PROVIDER || "resend").toLowerCase()] || PROVIDERS.resend;
  return (
    <article className="privacy">
      <h1>Privacyverklaring</h1>
      <p className="small">Versie {VERSIE}, {DATUM}</p>

      <p>
        Budget Noodpakket helpt huishoudens ontdekken hoe goed ze zijn voorbereid op een noodsituatie. Wij verwerken zo
        weinig mogelijk gegevens. Hieronder lees je welke gegevens we verwerken, waar, waarom, hoe lang en welke rechten
        je hebt.
      </p>

      <h2>Wie is verantwoordelijk?</h2>
      <p>
        Budget Noodpakket (budgetnoodpakket.nl) is een initiatief van DQ Compass, ingeschreven bij de Kamer van
        Koophandel onder nummer 42179271. DQ Compass is verantwoordelijk voor de verwerking van persoonsgegevens via
        deze website. Vragen of verzoeken over privacy stuur je naar <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
      </p>

      <h2>Kort samengevat</h2>
      <ul>
        <li>De scan is anoniem: geen naam, geen account.</li>
        <li>
          Antwoorden over medicijnen, medische hulpmiddelen en bijzondere voeding (dieet of allergie) blijven op je eigen
          apparaat. Ze worden niet naar ons verstuurd, niet opgeslagen en niet in de pdf of e-mail opgenomen.
        </li>
        <li>Je e-mailadres gebruiken we alleen om de pdf te versturen die je zelf aanvraagt. Geen nieuwsbrieven.</li>
        <li>We gebruiken geen cookies, geen Google Analytics en geen andere trackers.</li>
        <li>Een deel van de verwerking vindt buiten de EU plaats (zie &quot;Waar worden gegevens verwerkt?&quot;).</li>
      </ul>

      <h2>Welke gegevens verwerken we, en waarom?</h2>

      <h3>1. Gegevens die alleen op je apparaat blijven</h3>
      <p>
        Je antwoorden over dagelijkse medicijnen, een medisch hulpmiddel op stroom en bijzondere voeding worden alleen
        in je browser gebruikt voor de &quot;Medische check&quot; bij je uitslag. Ze worden niet verstuurd en niet
        opgeslagen, ook niet in je browser (geen cookies of lokale opslag). Sluit of ververs je de pagina, dan zijn ze
        weg; wij kunnen ze daarna ook niet terughalen. Deze antwoorden tellen niet mee in de voorbereidingsscore.
      </p>

      <h3>2. Je overige antwoorden en je uitslag</h3>
      <p>
        De andere antwoorden (zoals de samenstelling van je huishouden, je voorraden en voorzieningen) sturen we naar onze
        server. Die berekent je score en slaat antwoorden en uitslag op, zonder naam of e-mailadres, samen met een
        willekeurige, geheime code. We gebruiken deze gegevens om je uitslag te tonen, je de pdf te kunnen sturen en het
        rekenmodel te verbeteren met totalen.
      </p>
      <p className="small">Grondslag: gerechtvaardigd belang. Bewaartermijn: uiterlijk 24 maanden na de scan.</p>

      <h3>3. Je e-mailadres, als je de pdf aanvraagt</h3>
      <p>
        We gebruiken je e-mailadres alleen om die ene e-mail met de pdf te versturen. De pdf bevat je score, je scores per
        onderdeel, je belangrijkste niet-medische tekorten en landelijke noodinformatie; geen medische gegevens. In onze
        database bewaren we je e-mailadres niet. We bewaren alleen een versleutelde code (HMAC) van je e-mailadres en de
        scan, zodat dezelfde pdf niet twee keer naar hetzelfde adres gaat. Die code is zonder onze geheime sleutel niet
        terug te rekenen, maar geldt wel als gepseudonimiseerd persoonsgegeven.
      </p>
      <p className="small">
        Grondslag: het uitvoeren van je eigen verzoek. Bewaartermijn van de code: zolang de scan wordt bewaard, uiterlijk
        24 maanden.
      </p>

      <h3>4. Misbruikpreventie</h3>
      <p>
        Om te voorkomen dat de scan of de e-mailfunctie wordt misbruikt, beperken we het aantal scans en pdf-aanvragen per
        internetverbinding. Daarvoor slaan we geen IP-adres op, maar alleen een versleutelde code (HMAC) ervan, met het
        tijdstip. Ook dit is een gepseudonimiseerd persoonsgegeven. Deze codes worden na uiterlijk 24 uur automatisch
        verwijderd.
      </p>
      <p className="small">Grondslag: gerechtvaardigd belang (een veilige, betrouwbare dienst). Bewaartermijn: maximaal 24 uur.</p>

      <h3>5. Technische gegevens</h3>
      <p>
        Bij elk bezoek verwerkt onze hostingpartij technische gegevens zoals je IP-adres en browsertype, om de website te
        laten werken en te beveiligen. De logboeken van onze serverfuncties bevatten geen antwoorden of e-mailadressen
        en worden na 24 uur verwijderd.
      </p>
      <p className="small">Grondslag: gerechtvaardigd belang.</p>

      <h2>Waar worden gegevens verwerkt?</h2>
      <ul>
        <li>
          <strong>Netlify</strong> (hosting en serverfuncties). De serverfuncties, die je antwoorden en e-mailadres
          verwerken, draaien in <strong>Ohio, Verenigde Staten</strong>. De pagina&apos;s worden via het wereldwijde
          netwerk van Netlify geleverd. Netlify is een Amerikaans bedrijf; voor de doorgifte buiten de EU gelden de
          standaardcontractbepalingen van de Europese Commissie.
        </li>
        <li>
          <strong>Supabase</strong> (database): <strong>Frankfurt, Duitsland</strong>. Hier staan de scans, de
          versleutelde e-mailcodes en de tijdelijke codes voor misbruikpreventie.
        </li>
        <li><strong>{provider.name}</strong> {provider.text}</li>
      </ul>
      <p>
        Je gegevens worden dus niet uitsluitend binnen de EU verwerkt. We delen geen gegevens met andere partijen, tenzij
        de wet ons daartoe verplicht. We verkopen je gegevens nooit.
      </p>

      <h2>Cookies</h2>
      <p>
        Deze website plaatst geen cookies en gebruikt geen trackers of advertentienetwerken. Je ziet daarom ook geen
        cookiemelding.
      </p>

      <h2>Beveiliging</h2>
      <p>
        Verbindingen zijn versleuteld (https). De database is alleen bereikbaar voor onze eigen server. Persoonlijke
        uitslagen zijn niet te vinden via voorspelbare links. Wat de server ontvangt, wordt streng gecontroleerd:
        onbekende of medische gegevens worden geweigerd.
      </p>

      <h2>Je rechten</h2>
      <p>
        Je hebt het recht om je gegevens in te zien, te laten corrigeren of verwijderen, de verwerking te laten beperken,
        bezwaar te maken en je gegevens over te laten dragen. Stuur je verzoek naar{" "}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. We reageren binnen een maand.
      </p>
      <p>
        Omdat de scan anoniem is, kunnen we je uitslag alleen terugvinden als je ons de persoonlijke link of code van je
        uitslag stuurt, als je die hebt. Gegevens die alleen op je apparaat zijn gebruikt, hebben wij nooit ontvangen.
      </p>
      <p>
        Ben je niet tevreden over hoe wij met je gegevens omgaan? Dan kun je een klacht indienen bij de{" "}
        <a href="https://www.autoriteitpersoonsgegevens.nl" target="_blank" rel="noopener noreferrer">Autoriteit Persoonsgegevens</a>.
      </p>

      <h2>Datalekken</h2>
      <p>
        Gaat er onverhoopt iets mis met je gegevens, dan handelen we dat af volgens de AVG. Waar dat verplicht is, melden
        we het aan de Autoriteit Persoonsgegevens en aan de mensen om wie het gaat.
      </p>

      <h2>Wijzigingen</h2>
      <p>
        Verandert er iets aan hoe we gegevens verwerken, dan passen we deze verklaring aan. Bovenaan staan altijd de versie
        en de datum.
      </p>
    </article>
  );
}
