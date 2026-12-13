# Testrapport DQ-72 v1.0

Datum: 2026-12-13 · Resultaat: **109 van 109 tests geslaagd**

| Testscenario | Verwachte uitkomst | Werkelijke uitkomst | Status |
| --- | --- | --- | --- |
| D01 Migratie 002 draait zonder fouten | alle nieuwe kolommen en tabellen bestaan | Zoals verwacht | Geslaagd |
| D02 Bestaande gegevens blijven behouden | oude scan krijgt 'v0.1', e-mail ongewijzigd | Zoals verwacht | Geslaagd |
| D03 Migratie is veilig om opnieuw uit te voeren | geen fouten, geen dubbele gegevens | Zoals verwacht | Geslaagd |
| D04 Oude scan (v0.1) blijft opslaan na de migratie | rij zonder modelversie (= v0.1) | Zoals verwacht | Geslaagd |
| D05 Nieuwe DQ-72-scan opslaan en via privélink terugvinden | zelfde score | Zoals verwacht | Geslaagd |
| D06 Privélink is uniek | tweede rij met dezelfde code wordt geweigerd | Zoals verwacht | Geslaagd |
| D07 RLS staat aan op alle tabellen | geen toegang vanuit de browser zonder policy | Zoals verwacht | Geslaagd |
| D08 Prijzentabel weigert onzin | onbekende variant en negatieve prijs geven een fout | Zoals verwacht | Geslaagd |
| P01 Privélink is lang en willekeurig | 32 tekens, nooit twee keer dezelfde | Zoals verwacht | Geslaagd |
| P02 Medische gegevens worden niet opgeslagen | geen afhankelijkheid, voorraad of signaal in de rij | Zoals verwacht | Geslaagd |
| P03 Geen urenclaim in nieuwe scans | kolom 'hours' wordt niet gevuld | Zoals verwacht | Geslaagd |
| E01 Scores binnen 0–100, ondergrens ≤ bovengrens, volledigheid 0–1 | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E02 Effectieve gewichten tellen op tot 100%, ook na herverdeling | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E03 Monotonie: meer bevestigde voorraad verlaagt de score nooit | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E04 'Weet ik niet' levert nooit een hogere bevestigde score op dan een bekend antwoord | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E05 Niet van toepassing is neutraal: medische gegevens zonder afhankelijkheid veranderen niets | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E06 Kritieke signalen blijven zichtbaar, ongeacht de score | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E07 Reproduceerbaar: dezelfde invoer geeft exact dezelfde uitslag en audit trail | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E08 Prijzen en productgegevens beïnvloeden de score niet | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E09 Geen dubbele telling: een powerbank voor het hulpmiddel telt niet ook voor telefoons | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E10 Volledigheid stijgt (of blijft gelijk) als een onzeker onderdeel wordt bevestigd | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H01 Belooft geen overlevingstijd meer | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H02 56% met bron van de Rijksoverheid (geen CBS) | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H03 Persoonlijk verhaal staat er letterlijk | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H04 €4,95 staat er, als 'Binnenkort beschikbaar', zonder betaallink | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H05 Alle links wijzen naar bestaande pagina's of secties | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H06 Vier knoppen naar de gratis scan | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| H07 Score-disclaimer en ontwerpkeuzes worden genoemd | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L01 Postcode 3511 | Utrecht, veiligheidsregio Utrecht, Radio M Utrecht 93.1 FM | Zoals verwacht | Geslaagd |
| L02 Nieuwste indeling wordt gekozen | jaarcode 2025 boven 2016 en 2020 | Zoals verwacht | Geslaagd |
| L03 Regiodienst onbereikbaar | wel gemeente en provincie, geen verzonnen rampenzender | Zoals verwacht | Geslaagd |
| L04 Onbekende postcode | 'niet gevonden' | Zoals verwacht | Geslaagd |
| L05 Ongeldige invoer | geen verzoek naar PDOK | Zoals verwacht | Geslaagd |
| L06 Postcodedienst onbereikbaar | nette foutmelding | Zoals verwacht | Geslaagd |
| L07 Alle 25 veiligheidsregio's hebben een omroep met minstens één FM-frequentie | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L08 FM-frequenties liggen in de FM-band (87,5–108 MHz) | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L09 Regio's worden herkend op code én op naam (ook 'Hollands-Midden' en 'Limburg-Zuid') | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L10 Coördinaat uit PDOK wordt goed gelezen | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L11 Elke bron heeft een URL en controledatum | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| L12 Lokale opzoeklogica slaat niets op (bewaard voor het betaalde rapport) | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| M01 Voorbeeld 1 (alleenstaand, alles op orde) | score 100, geen signalen | Zoals verwacht | Geslaagd |
| M02 Voorbeeld 2 (gezin) | zelfde uitkomst als het rekenvoorbeeld in de tests: 37 / 50 | Zoals verwacht | Geslaagd |
| M03 Voorbeeld 3 (hulpmiddel zonder back-up) | hoge score, KRITIEK, label niet 'Voorbereid' | Zoals verwacht | Geslaagd |
| M04 Uitslag en beide methodologiepagina's tonen dezelfde verplichte verantwoordingstekst | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| M05 Technische methodologie heeft alle 21 hoofdstukken | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| M06 Gewichten en grenzen komen uit de modelconfiguratie, niet overgetypt | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| M07 Elke officiële richtlijn heeft een bron-URL en raadpleegdatum | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| M08 Publiekspagina noemt geen urenvoorspelling als uitkomst | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV01 Noemt verantwoordelijke, KvK-nummer en contactadres | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV02 Noemt alle drie de verwerkers en de databaselocatie | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV03 Noemt bewaartermijn, rechten en klachtrecht bij de AP | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV04 'Geen cookies of trackers' klopt met de code | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV05 'E-mailadres niet in database' klopt met de verzendcode en migratie | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| PV06 Oude tips-route is verwijderd; footer en formulier linken naar /privacy | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R01 Zes categorieën met dezelfde scores als de berekening | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R02 Tekorten op ernst: kritiek eerst, maximaal drie, advies alleen bij het eerste | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R03 Geen verzonnen tekorten: volledig voorbereid | nul tekorten | Zoals verwacht | Geslaagd |
| R04 Landelijke noodinformatie: 112, 0900-8844, 1400, NL-Alert, Denk vooruit | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R05 Pdf is precies één A4, ook in het slechtste geval (alle kritieke signalen) | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R06 Pdf past op één A4 voor 500 willekeurige huishoudens | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R07 Uitslagpagina bevat geen tips-inschrijving, printknop, postcode of noodkaart | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| R08 Delen bevat alleen de link naar de scan, geen score | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E01 Geldige aanvraag | één e-mail met pdf-bijlage en idempotency-sleutel | Zoals verwacht | Geslaagd |
| E02 Tweede aanvraag naar hetzelfde adres | geen tweede e-mail | Zoals verwacht | Geslaagd |
| E03 Maximaal drie adressen per scan | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E04 Resend faalt | nette foutmelding, claim vrijgegeven, opnieuw proberen kan | Zoals verwacht | Geslaagd |
| E05 Gemanipuleerde antwoorden (andere score dan opgeslagen) | geweigerd | Zoals verwacht | Geslaagd |
| E06 Ongeldig adres, onbekende code, verlopen scan, honeypot en geen sleutel | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| E07 Migratie 003 is alleen toevoegend en slaat geen e-mailadres op | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S01 Eenpersoonshuishouden, alles bevestigd voldoende | 100, volledig, geen signalen | Zoals verwacht | Geslaagd |
| S02 Rekenvoorbeeld gezin 2+2 | bevestigd 37, mogelijk 50, volledigheid 83,5%, KRITIEK water | Zoals verwacht | Geslaagd |
| S03 Huishouden met hond zonder voer | aandachtspunt en lagere voedseldekking | Zoals verwacht | Geslaagd |
| S04 Hulpmiddel op stroom zonder back-up | KRITIEK, nooit label 'Voorbereid' | Zoals verwacht | Geslaagd |
| S05 Alles 'weet ik niet' | bevestigd 0, voorlopig, signalen 'niet vastgesteld' | Zoals verwacht | Geslaagd |
| S06 Medicijnen niet van toepassing | gewichten herverdeeld binnen gezondheid | Zoals verwacht | Geslaagd |
| S07 Lege powerbank | telefoon niet aanwezig, geen punten | Zoals verwacht | Geslaagd |
| S08 Barbecue binnen als verwarming | warmte 0 en KRITIEK | Zoals verwacht | Geslaagd |
| S09 Regenton als drinkwaterbron | geen bevestigde dekking en KRITIEK | Zoals verwacht | Geslaagd |
| S10 40 liter bij behoefte 36 | 100%, reserve 4 liter, geen extra punten | Zoals verwacht | Geslaagd |
| S11 Eén powerbank voor hulpmiddel én telefoons | telefoons krijgen niets | Zoals verwacht | Geslaagd |
| S12 Extreme invoer | geen fouten, score binnen 0–100 | Zoals verwacht | Geslaagd |
| S13 Gekookt voedsel telt alleen met bevestigde kookvoorziening | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S14 Andere dranken tellen alleen in de mogelijke score, maximaal 25% | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S15 Gewichten tellen op tot 100% (categorieën en per categorie) | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S16 Afronding: half naar boven | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S17 Modelversie wordt vastgelegd; onbekende versie geeft een fout | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| S18 Bekende hoeveelheid drinkwater plus andere dranken | status bevestigd, niet onzeker | Zoals verwacht | Geslaagd |
| U01 Drie belangrijkste tekorten voor het voorbeeldgezin | drinkwater met 24 liter tekort bovenaan | Zoals verwacht | Geslaagd |
| U02 Onzekere onderdelen staan niet bij de tekorten | alleen bevestigde of ontbrekende onderdelen | Zoals verwacht | Geslaagd |
| U03 Volledig voorbereid | geen tekorten | Zoals verwacht | Geslaagd |
| U04 Berekeningstoelichting | 6 categorieën, 19 onderdelen, bijdragen tellen op tot de score | Zoals verwacht | Geslaagd |
| U05 Bewaarde uitslag (privélink) | toelichting werkt, medisch onderdeel gemarkeerd als niet opgeslagen | Zoals verwacht | Geslaagd |
| U06 Bedragen netjes geformatteerd | euro's en liters in het Nederlands | Zoals verwacht | Geslaagd |
| U07 Privélinkpagina wordt niet geïndexeerd | robots noindex | Zoals verwacht | Geslaagd |
| U08 Geen belofte van e-mail die nog niet wordt verstuurd | Regel geldt voor alle 2.000 testhuishoudens | Zoals verwacht | Geslaagd |
| U09 Niet van toepassing | geen dekking of gewicht getoond | Zoals verwacht | Geslaagd |
| U10 Percentages met komma | 35,7% | Zoals verwacht | Geslaagd |
| U11 Medicijnen | geen verwarrende 'aanwezig: onbekend' | Zoals verwacht | Geslaagd |
| V01 Beste antwoorden overal | route klaar, score 100, geen signalen | Zoals verwacht | Geslaagd |
| V02 Water: 'ja, 36 liter' en 'nee | 36 liter ingevuld' | Zoals verwacht | Geslaagd |
| V03 Contant geld: 'ja' en 'nee | €200 ingevuld' | Zoals verwacht | Geslaagd |
| V04 Water 'weet ik niet' | liters onbekend, geen bevestigde dekking | Zoals verwacht | Geslaagd |
| V05 Antwoord op een verborgen vraag telt niet | babyvoeding zonder baby wordt genegeerd | Zoals verwacht | Geslaagd |
| V06 Eerder antwoord wijzigen maakt afhankelijk antwoord ongeldig | autoradio vervalt zonder auto | Zoals verwacht | Geslaagd |
| V07 Gekookt voedsel zonder kooktoestel | telt niet, met barbecue binnen | Zoals verwacht | Geslaagd |
| V08 Inductie | optie 'gasfornuis' wordt niet aangeboden | Zoals verwacht | Geslaagd |
| V09 Richtlijnen in de vraagtekst | 36 liter en €200 voor gezin 2+2 | Zoals verwacht | Geslaagd |
| V10 Alle routes (1.000 willekeurige) | eindigen, geldige score, elk onderdeel beantwoord of niet van toepassing | Zoals verwacht | Geslaagd |
| V11 Geen urenclaim meer op de scanpagina | geen 'houden het … uur vol' | Zoals verwacht | Geslaagd |
