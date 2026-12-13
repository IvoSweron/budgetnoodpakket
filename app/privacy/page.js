// Privacyverklaring. Beschrijft wat de site technisch werkelijk doet.
// Bij elke wijziging aan gegevensverwerking: deze pagina bijwerken en de
// versie en datum verhogen.

export const metadata = {
  title: "Privacyverklaring – Budget Noodpakket",
  description: "Welke gegevens Budget Noodpakket verwerkt, waarom, hoe lang en wat je rechten zijn.",
};

const VERSIE = "1.0";
const DATUM = "13 december 2026";
const EMAIL = "info@budgetnoodpakket.nl";

export default function PrivacyPage() {
  return (
    <article className="privacy">
      <h1>Privacyverklaring</h1>
      <p className="small">Versie {VERSIE}, {DATUM}</p>

      <p>
        Budget Noodpakket helpt huishoudens ontdekken hoe goed ze zijn voorbereid op een noodsituatie. Wij gaan
        zorgvuldig om met je gegevens en verwerken zo weinig mogelijk. In deze verklaring lees je welke gegevens we
        verwerken, waarom, hoe lang we ze bewaren en welke rechten je hebt.
      </p>

      <h2>Wie is verantwoordelijk?</h2>
      <p>
        Budget Noodpakket (budgetnoodpakket.nl) is een initiatief van DQ Compass, ingeschreven bij de Kamer van
        Koophandel onder nummer 42179271. DQ Compass is verantwoordelijk voor de verwerking van persoonsgegevens
        via deze website.
      </p>
      <p>Vragen of verzoeken over privacy kun je sturen naar <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>

      <h2>Kort samengevat</h2>
      <ul>
        <li>De scan is anoniem: we vragen niet naar je naam en je hebt geen account nodig.</li>
        <li>Antwoorden over medicijnen en medische hulpmiddelen gebruiken we alleen om je score te berekenen. We slaan ze niet op.</li>
        <li>Je e-mailadres gebruiken we alleen om de pdf te versturen die je zelf aanvraagt. We slaan het niet op in onze database en sturen je geen nieuwsbrieven.</li>
        <li>We gebruiken geen cookies, geen Google Analytics en geen andere trackers.</li>
        <li>We verkopen je gegevens nooit.</li>
      </ul>

      <h2>Welke gegevens verwerken we, en waarom?</h2>

      <h3>1. Je antwoorden en je uitslag</h3>
      <p>
        Als je de scan doet, slaan we je antwoorden en je berekende uitslag op, zonder naam of e-mailadres. Uit je
        antwoorden halen we vooraf alles weg wat over medicijnen of medische hulpmiddelen gaat. We gebruiken de
        opgeslagen gegevens om je uitslag te tonen, om je de pdf te kunnen sturen en om het rekenmodel te verbeteren
        met geanonimiseerde totalen.
      </p>
      <p className="small">
        Grondslag: gerechtvaardigd belang (een werkende scan en verbetering ervan). Bewaartermijn: uiterlijk 24
        maanden na de scan, daarna verwijderen we de gegevens.
      </p>

      <h3>2. Je e-mailadres, als je de pdf aanvraagt</h3>
      <p>
        Vraag je je uitslag als pdf aan, dan gebruiken we je e-mailadres alleen om die ene e-mail te versturen. In
        onze database bewaren we je e-mailadres niet. We bewaren alleen een onherleidbare code (een hash), zodat
        dezelfde pdf niet twee keer naar hetzelfde adres wordt gestuurd. De e-mail wordt verstuurd via Resend
        (zie hieronder). Resend bewaart verzendgegevens, zoals het adres en het tijdstip van verzending, volgens
        zijn eigen bewaartermijnen.
      </p>
      <p className="small">
        Grondslag: uitvoering van de dienst die je zelf aanvraagt. Bewaartermijn van de hash: zolang de scan bewaard
        blijft, uiterlijk 24 maanden.
      </p>

      <h3>3. Technische gegevens</h3>
      <p>
        Bij elk bezoek verwerkt onze hostingpartij technische gegevens, zoals je IP-adres en het type browser. Dat is
        nodig om de website te laten werken en te beveiligen. Wij slaan je IP-adres niet op in onze database.
        De logboeken van de serverfuncties worden na 24 uur verwijderd.
      </p>
      <p className="small">Grondslag: gerechtvaardigd belang (een veilige, werkende website).</p>

      <h2>Met wie delen we gegevens?</h2>
      <p>We werken met drie dienstverleners (verwerkers). Zij verwerken gegevens alleen in onze opdracht:</p>
      <ul>
        <li><strong>Supabase</strong>: database met de scans. Onze database staat in Frankfurt (Duitsland), binnen de EU.</li>
        <li>
          <strong>Netlify</strong>: hosting van de website. Netlify is een Amerikaans bedrijf. Voor doorgifte van gegevens
          buiten de EU gelden de standaardcontractbepalingen van de Europese Commissie.
        </li>
        <li>
          <strong>Resend</strong>: verzending van de pdf per e-mail, vanuit de EU-regio (Ierland). Resend is een Amerikaans
          bedrijf en is gecertificeerd onder het EU-VS Data Privacy Framework.
        </li>
      </ul>
      <p>We delen geen gegevens met andere partijen, tenzij de wet ons daartoe verplicht.</p>

      <h2>Cookies</h2>
      <p>
        Deze website plaatst geen cookies en gebruikt geen trackers of advertentienetwerken. Je ziet daarom ook geen
        cookiemelding.
      </p>

      <h2>Beveiliging</h2>
      <p>
        We nemen passende maatregelen om je gegevens te beschermen. Verbindingen zijn versleuteld (https). De
        database is alleen bereikbaar voor onze eigen server. Persoonlijke uitslagen zijn niet te vinden via
        voorspelbare links.
      </p>

      <h2>Je rechten</h2>
      <p>
        Je hebt het recht om je gegevens in te zien, te laten corrigeren of verwijderen, de verwerking te laten
        beperken, bezwaar te maken en je gegevens over te laten dragen. Stuur je verzoek naar{" "}
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. We reageren binnen een maand.
      </p>
      <p>
        Omdat de scan anoniem is, kunnen we je uitslag alleen terugvinden als je ons de persoonlijke link of code
        van je uitslag stuurt, als je die hebt.
      </p>
      <p>
        Ben je niet tevreden over hoe wij met je gegevens omgaan? Dan kun je een klacht indienen bij de{" "}
        <a href="https://www.autoriteitpersoonsgegevens.nl" target="_blank" rel="noopener noreferrer">Autoriteit Persoonsgegevens</a>.
      </p>

      <h2>Datalekken</h2>
      <p>
        Gaat er onverhoopt iets mis met je gegevens, dan handelen we dat af volgens de AVG. Waar dat verplicht is,
        melden we het aan de Autoriteit Persoonsgegevens en aan de mensen om wie het gaat.
      </p>

      <h2>Wijzigingen</h2>
      <p>
        Verandert er iets aan hoe we gegevens verwerken, dan passen we deze verklaring aan. Bovenaan staan altijd de
        versie en de datum.
      </p>
    </article>
  );
}
