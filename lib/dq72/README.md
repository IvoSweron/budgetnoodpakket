# DQ-72 rekenkern

De rekenkern berekent de 72-uurs voorbereidingsscore. Hij heeft geen schermen,
geen database en geen productgegevens: dezelfde invoer en modelversie geven
altijd dezelfde uitslag.

## Gebruik

```js
import { computeResult } from "@/lib/dq72";
const uitslag = computeResult(huishoudfeiten); // standaard model 1.0
```

## Bestanden

| Bestand | Inhoud |
| --- | --- |
| `config/v1.0/model.json` | Gewichten, richtlijnen met bron, ontwerpkeuzes en kritieke grenzen. Wijzigen = nieuwe modelversie (map `v1.1`) |
| `facts.js` | Formaat van de huishoudfeiten en het opschonen van de invoer |
| `evaluate.js` | Laag 1–3: behoefte, dekking, bruikbaarheid en afhankelijkheden per onderdeel |
| `flags.js` | Laag 4: kritieke tekorten (KRITIEK, AANDACHTSPUNT, NIET_VASTGESTELD) |
| `score.js` | Categoriescores, bevestigde en mogelijke score, volledigheid |
| `index.js` | `computeResult()` en de audit trail |

## Uitslag (belangrijkste velden)

- `scoreConfirmed` – bevestigde score (groot getal op de uitslag)
- `scorePossible` – score als alle onzekere onderdelen in orde blijken
- `completeness` – volledigheid van de beoordeling (0–1)
- `provisional` – true onder 60% volledigheid
- `flags` – kritieke tekorten en aandachtspunten
- `uncertainties` – onzekere onderdelen, gesorteerd op mogelijke winst in punten
- `audit` – per onderdeel: behoefte, beschikbaar, tekort, status, gewichten en bijdrage

## Een nieuwe modelversie maken

1. Kopieer `config/v1.0` naar `config/v1.1` en pas daar de waarden aan.
2. Voeg de versie toe aan `MODELS` in `index.js`.
3. Oude scans blijven met hun eigen versie berekend en uitgelegd.

## Tests

`npm test` draait alle scenario- en eigenschapstests. `npm run test:rapport`
maakt daarnaast `TESTRAPPORT.md`.
