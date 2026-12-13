# Privacy, beveiliging en e-mail – DQ-72 v1.1

Versie: 13 december 2026 · Branch `privacy/v1.1-medisch-lokaal`

## 1. DQ-72 v1.1 – specificatie

**Wat verandert ten opzichte van v1.0**

| Onderdeel (categorie Gezondheid en hygiëne) | Gewicht v1.0 | Gewicht v1.1 |
|---|---|---|
| Medicijnen en hulpmiddelen | 0,50 | — (telt niet meer mee) |
| EHBO | 0,25 | 0,50 |
| Hygiëne | 0,25 | 0,50 |

- Categoriegewichten blijven gelijk (water en voedsel 0,30, energie 0,20, communicatie 0,15, gezondheid 0,15, geld 0,10, noodplan 0,10; som 1,00). Binnen elke categorie tellen de onderdelen op tot 1,00 (test T05).
- De regel "powerbank gaat eerst naar het medisch hulpmiddel" vervalt in de score.
- Een kritiek medisch signaal verlaagt het label niet meer.
- Bijzondere voeding (dieet/allergie) telde al niet mee in de score; het signaal verhuist naar de lokale check.
- Alle andere regels, richtlijnen, statussen, scoregrenzen en de herverdeling van niet-toepasselijke onderdelen zijn ongewijzigd.

**Waarom:** medische en dieetgegevens zijn gezondheidsgegevens. Door ze buiten de score te houden, kan de server de score volledig zelf narekenen zonder die gegevens te ontvangen. Er hoeft geen browserscore vertrouwd te worden.

**Gevolgen voor de totaalscore**
- Zonder medische afhankelijkheid: identieke score in v1.0 en v1.1 (getest op 2.000 huishoudens, T01).
- Met medische afhankelijkheid: de score kan hoger of lager uitvallen, omdat het gewicht van het medische onderdeel naar EHBO en hygiëne gaat.

**Oude scores:** v1.0-uitslagen blijven v1.0 en worden met hun eigen versie getoond, zonder herberekening. De versie staat in elke uitslag en pdf.

**Lokale medische check:** `lib/dq72/local-medical.js` gebruikt in de browser de bestaande v1.0-regels en -teksten voor medicijnen, hulpmiddel, bijzondere voeding en de powerbank-toelichting. Er komen geen nieuwe adviezen bij. De check staat alleen in het werkgeheugen van de pagina, niet in localStorage, sessionStorage of cookies, en verdwijnt bij sluiten of verversen.

## 2. Gegevensstromen na v1.1

| Route | Ontvangt | Slaat op | Gaat naar | Logs |
|---|---|---|---|---|
| POST /api/scan | `modelVersion`, gecontroleerde scanantwoorden zonder medisch/dieet; IP via Netlify | uitslag + antwoorden (geen medisch/dieet), privécode; HMAC(IP) in `rate_events` ≤ 24 u | Supabase (Frankfurt) | alleen foutcode |
| POST /api/report | idem + e-mailadres + privécode | HMAC(scan+e-mail) in `report_sends`; HMAC(IP) ≤ 24 u | Supabase; e-mailaanbieder (Resend of AhaSend) met pdf | alleen aanbieder, status, korte melding |
| GET /api/result/[code], /uitslag/[code] | privécode, IP | – | leest Supabase | alleen foutcode |
| POST /api/lead | **verwijderd** | | | |
| v0.1-formaat | **verwijderd** (400) | | | |

Netlify Functions draaien in Ohio (VS). Supabase draait in Frankfurt.

## 3. API-validatie (`lib/validate.js`)

- Maximaal 8 KB per verzoek. Een volledige scan is ongeveer 0,7 KB, dus er is ruim marge.
- Alleen geldige JSON. Op het hoogste niveau alleen `modelVersion` + `facts` (scan), of `modelVersion`, `email`, `token`, `facts`, `website` (pdf).
- Modelversie verplicht: alleen "DQ-72 v1.1".
- Expliciet schema per onderdeel: type, bereik, toegestane waarden. Onbekende velden worden geweigerd, ook `__proto__`.
- Medische en dieetvelden worden actief geweigerd (`medisch_niet_toegestaan`).

## 4. Misbruikpreventie

| Limiet | Standaard | Variabele |
|---|---|---|
| Pdf-aanvragen per IP per uur | 5 | `RATE_LIMIT_REPORTS_PER_HOUR` |
| Scans per IP per uur | 30 | `RATE_LIMIT_SCANS_PER_HOUR` |
| Pdf's totaal per 24 uur | 30 | `REPORT_DAILY_LIMIT` |
| Adressen per scan | 3 | vast |
| Aanvragen na de scan | binnen 24 uur | vast |

- **Pseudonimisering:** IP-adres en e-mailadres worden alleen opgeslagen als HMAC-SHA256 met `PSEUDONYM_SECRET`. Dat zijn gepseudonimiseerde persoonsgegevens, niet anoniem.
- **Verwijdering na 24 uur:** bij elke controle in de app, en elk kwartier via pg_cron (migratie 005). Beide getest; de taak tegen echte PostgreSQL (T17).
- **Gedeelde IP-adressen:** een gezin haalt de limieten niet. Een groot kantoor of school achter één IP-adres kan de scanlimiet halen. De uitslag blijft dan zichtbaar, maar wordt niet bewaard. Verhoog de limiet zo nodig via de variabele.
- **De daglimiet van 30** past bij het gratis plan van AhaSend (1.000 e-mails per maand).

**E-mailbevestiging vooraf (dubbele opt-in): onderzocht, niet gebouwd.**
- Voordelen: niemand kan de pdf naar het adres van een ander laten sturen.
- Nadelen: twee e-mails per aanvraag (dubbel quotumverbruik), meer stappen voor de bezoeker, en een openstaande aanvraag moet tijdelijk bewaard worden.
- De inhoud van de pdf is onschuldig, en er gelden al limieten per scan, per IP en per dag. Advies: niet bouwen, het aantal verzendingen volgen en pas bouwen bij misbruik.

## 5. AhaSend-integratie (`lib/report/providers.js`)

- API v2: `POST https://api.ahasend.com/v2/accounts/{account_id}/messages`, `Authorization: Bearer`, `Idempotency-Key`.
- De pdf gaat mee als `attachments[]` met `file_name`, `content_type: application/pdf`, `base64: true` en `data`.
- Afzender: `REPORT_FROM_EMAIL` → `{ name: "Budget Noodpakket", email: "info@budgetnoodpakket.nl" }`.
- Sandbox: `AHASEND_SANDBOX=true` zet `sandbox: true`. Er wordt dan niets bezorgd en er gaat niets van het tegoed af.
- Een antwoord met status 202 wordt per bericht gecontroleerd: alleen `queued` of `scheduled` telt als gelukt.
- Keuze van de aanbieder via `EMAIL_PROVIDER` (`resend` is de standaard, `ahasend` is nieuw). Resend blijft werken tot de overstap.

**Variabelen**

| Nieuw (AhaSend) | Bestaand (Resend, later verwijderen) | Gedeeld |
|---|---|---|
| `EMAIL_PROVIDER=ahasend` | `RESEND_API_KEY` | `REPORT_FROM_EMAIL` |
| `AHASEND_API_KEY` (geheim, alleen verzenden, beperkt tot budgetnoodpakket.nl) | | `PSEUDONYM_SECRET` (nieuw, geheim, verplicht) |
| `AHASEND_ACCOUNT_ID` | | `RATE_LIMIT_*`, `REPORT_DAILY_LIMIT` (optioneel) |
| `AHASEND_SANDBOX=true` (alleen tijdens testen) | | |

**DNS voor AhaSend:** de exacte waarden staan in het dashboard van AhaSend.
- **Toevoegen:** een return-path CNAME en de DKIM-CNAMEs `managed._domainkey` en `managed2._domainkey`.
- **Niet doen:**
  - Geen MX-record op het hoofddomein toevoegen, want dat breekt het doorsturen van info@ bij mijn.host.
  - De bestaande `_dmarc`-regel (`p=reject`) niet vervangen door het voorbeeld van AhaSend (`p=quarantine`), want dat is zwakker.
  - Het SPF-record niet aanpassen; met een return-path is dat niet nodig.

**Na de overstap verwijderen (na akkoord):**
- `RESEND_API_KEY` in Netlify.
- In Resend: het domein en de API-sleutel.
- De DNS-records van Resend: `resend._domainkey` (TXT), `send` (CNAME) en `rsend` (CNAME). Controleer eerst dat niets anders ze gebruikt.

## 6. Beveiligingscontrole (OWASP API Top 10, 2023)

| Risico | Bevinding | Status |
|---|---|---|
| API1 Toegang tot objecten | Uitslag alleen met een privécode van 192 bits; geen ID's naar buiten | In orde |
| API2 Authenticatie | Geen accounts; de service-role-sleutel staat alleen op de server (`lib/supabaseAdmin.js`), er is geen `NEXT_PUBLIC_SUPABASE` | In orde |
| API3 Eigenschappen | Strikt invoerschema; `publicResult` geeft alleen een vaste lijst velden terug | Opgelost in v1.1 |
| API4 Resourcegebruik | 8 KB-limiet, limieten per IP, daglimiet | Opgelost; zie restrisico 1 |
| API6 Bedrijfsprocessen (e-mail) | Max. 3 per scan, 5 per IP per uur, daglimiet, idempotency, honeypot | Opgelost; zie restrisico 2 |
| API7 SSRF | Alleen vaste adressen van aanbieders | In orde |
| API8 Configuratie | `no-store` op de API's, `noindex` op uitslagen; RLS aan op alle tabellen zonder openbare policies; nieuwe tabellen alleen voor `service_role` | In orde; zie restrisico 3 |
| API9 Inventaris | v0.1-formaat en `/api/lead` verwijderd | Opgelost |
| API10 Externe API's | Antwoorden van Resend en AhaSend worden gecontroleerd; geen details naar de browser | In orde |
| Logging | Alleen foutcodes; geen foutobjecten, adressen of antwoorden (T23) | Opgelost |

## 7. Voorstel historische opschoning (NIET uitvoeren zonder akkoord)

Stap 0 is alleen lezen: tel eerst met de query's uit de analyse, en deel alleen de aantallen.

| Gegevens | Voorstel | Gevolg voor privélinks |
|---|---|---|
| v0.1-scans: `answers` (bevat medicijnvraag q12), `profile` | A: `update public.scans set answers = null, profile = null where model_version = 'v0.1';` (scores blijven). B: de rijen verwijderen | Geen: v0.1 had geen privélinks |
| v1.0-scans: dieetvelden in `facts` | `update public.scans set facts = facts #- '{household,specialDiet}' #- '{voedsel,specialDietCovered}' where model_version = 'DQ-72 v1.0';` | Geen; de score blijft gelijk |
| v1.0-scans: aandachtspunt "bijzondere voeding" in `critical_flags` | De flag uit de array filteren (SQL lever ik na akkoord) | Het aandachtspunt verdwijnt uit de bewaarde uitslag |
| v1.0-scans: powerbank-toelichting over het hulpmiddel in `audit` | De regel uit `audit[telefoon].dependencies` filteren | De toelichting is iets korter; de score blijft gelijk |
| `report_sends`: oude hashes zonder geheime sleutel (sha256) | Rijen ouder dan 48 uur verwijderen; daarna een vaste bewaartermijn van 48 uur via pg_cron (de rijen zijn alleen binnen 24 uur na een scan nodig) | Geen |
| `leads` (oude tips-inschrijving) | Rijen verwijderen; tabel later laten vallen | Geen |
| Back-ups | Verwijderde gegevens blijven in back-ups tot de bewaartermijn van je Supabase-plan verloopt (zie Database → Backups); vastleggen in het verwerkingsregister | – |
| Verzonden e-mails van eigen tests (12 december, pdf's met medische signalen) | In het dashboard van Resend bekijken en zo mogelijk verwijderen | – |
| Netlify-logboeken | Verdwijnen na 24 uur vanzelf | – |

## 8. Resterende risico's

1. **Scanlimiet te omzeilen via veel IP-adressen (botnet).** Dat vult de database. Een daglimiet op scans of een CAPTCHA is later mogelijk.
2. **De pdf kan naar het adres van een ander worden gestuurd.** Dat blijft binnen de limieten, en de inhoud is onschuldig. Zie de afweging over dubbele opt-in in hoofdstuk 4.
3. **Nog geen security-headers** (Content-Security-Policy en dergelijke). Advies: toevoegen in `next.config.mjs`; dat is een aparte wijziging.
4. **Netlify Functions draaien in de VS (Ohio).** Een EU-regio vraagt een betaald abonnement.
5. **De e-mailhash wordt maximaal 24 maanden bij de scan bewaard.** Voorstel: verkorten naar 48 uur (zie het opschoonplan).
6. **Scans worden nog niet automatisch na 24 maanden verwijderd.** Dit staat gepland in stap 9 van de masteropdracht.

## 9. Juridische aandachtspunten (voor een privacydeskundige)

1. Is gerechtvaardigd belang een voldoende grondslag voor het bewaren van gepseudonimiseerde scans (privécode, HMAC van het e-mailadres) gedurende 24 maanden?
2. Valt de lokale beoordeling van gezondheidsgegevens in de browser buiten de verwerking door de verwerkingsverantwoordelijke (geen ontvangst, geen opslag)? Is er dan geen uitzondering op artikel 9 AVG nodig?
3. Doorgifte naar de VS (Netlify Functions in Ohio, Resend): volstaan de standaardcontractbepalingen en het Data Privacy Framework? Is een doorgifte-effectbeoordeling (TIA) nodig?
4. Grondslag en bewaartermijn van gepseudonimiseerde IP-adressen voor misbruikpreventie (24 uur).
5. Beoordeling van de e-mails van 12 december met medische signalen: waarschijnlijk alleen eigen tests; nagaan.
6. De verwerkersovereenkomsten met Supabase, Netlify, Resend en AhaSend (ahasend.com/dpa) zijn aanwezig en geaccepteerd.
7. Is de handelsnaam "Budget Noodpakket" geregistreerd bij de KvK onder DQ Compass?
