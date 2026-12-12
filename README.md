# Budget Noodpakket – 72-uurs scan (versie 0.1)

Deze versie bevat:
- een startpagina (`/`)
- de scan met 4 profielvragen en 20 scorevragen (`/scan`)
- de uitslag: 72-uurs meter, risicocategorie, score per onderdeel, gratis tip en deelknoppen
- het opslaan van scans en e-mailadressen in Supabase

Nog niet in deze versie: betaling, het rapport en de generator.

## Installeren in 4 stappen

### 1. Database klaarzetten in Supabase
1. Open je project `budgetnoodpakket` in Supabase.
2. Ga naar **SQL Editor** → **New query**.
3. Plak de inhoud van `supabase/schema.sql` en klik op **Run**.
4. Ga naar **Project Settings** → **API** (of **Data API**). Noteer:
   - de **Project URL**
   - de **service_role** key (geheim, deel deze met niemand)

### 2. Code op GitHub zetten
1. Pak de zip uit op je computer.
2. Open je lege repository `budgetnoodpakket` op github.com.
3. Klik op **uploading an existing file** (of **Add file** → **Upload files**).
4. Sleep **de inhoud** van de map (dus de mappen `app`, `lib`, `supabase` en de losse bestanden) naar het venster. Niet de map zelf.
5. Klik onderaan op **Commit changes**.

Tip: verborgen bestanden zoals `.gitignore` en `.env.example` zie je op een Mac pas met Cmd+Shift+punt. Ze zijn niet nodig om de site te laten werken.

### 3. Site koppelen in Netlify
1. Ga in Netlify naar **Add new site** → **Import an existing project** → **GitHub**.
2. Kies de repository `budgetnoodpakket`. Netlify herkent Next.js zelf; laat de instellingen staan.
3. Klik vóór het publiceren op **Add environment variables** (of later: **Site configuration** → **Environment variables**) en voeg toe:
   - `SUPABASE_URL` = je Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = je service_role key
4. Klik op **Deploy**. Na een paar minuten krijg je een testadres zoals `iets-willekeurigs.netlify.app`.

### 4. Testen
1. Open het testadres, ga naar `/scan` en doe de scan.
2. Vul op de uitslagpagina een e-mailadres in.
3. Kijk in Supabase bij **Table Editor**: in `scans` en `leads` moet een nieuwe regel staan.

## Vragen aanpassen
Alle vragen, punten, tips en teksten staan in `lib/questions.js`. Pas het bestand aan op GitHub (potloodje), klik op **Commit changes**, en Netlify zet de nieuwe versie automatisch online.

## Privacy
- De service_role key staat alleen bij Netlify, nooit in de code op GitHub.
- De tabellen zijn afgeschermd: vanuit de browser kan niemand gegevens lezen.
- Bij de e-mail wordt de toestemmingstekst opgeslagen (AVG).

## Database bijwerken naar DQ-72 (migratie 002)

Nodig vóórdat de nieuwe scan (fase 2, stap 3) live gaat. De huidige scan blijft
zowel vóór als na de migratie gewoon werken.

1. Maak een back-up: Supabase → **Database** → **Backups** (of exporteer de tabellen `scans` en `leads` via de Table Editor).
2. Open **SQL Editor** → **New query**.
3. Plak de inhoud van `supabase/migrations/002_dq72_v1.sql` en klik op **Run**.
4. Controleer in de **Table Editor**: `scans` heeft nieuwe kolommen (o.a. `model_version`, `result_token`), en er zijn twee nieuwe tabellen: `scan_history` en `prices`.

De migratie verwijdert niets en is veilig om nog een keer uit te voeren.
Bestaande scans krijgen `model_version = 'v0.1'`.

## Tests

```
npm install
npm test               # alle tests
npm run test:rapport   # tests + TESTRAPPORT.md
```
