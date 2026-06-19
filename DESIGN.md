# UltraPlanner — Technisch ontwerp

Een frontend-only single-page applicatie voor het plannen van ultra-endurance
wandelingen. De app berekent de totale duur en de verwachte eindtijd op basis
van afstand, wandeltempo, stops en starttijd, en toont realtime een volledige
chronologische tijdlijn.

## 0. Kernprincipe

Er zijn twee gescheiden lagen:

1. **Invoermodel (`WalkPlan`)** — de *bewerkbare* bron van waarheid. Dit is wat
   de gebruiker aanpast en wat persistent wordt bewaard (localStorage).
2. **Tijdlijn (`Timeline`: events + segmenten)** — een *pure afgeleide
   projectie* van het invoermodel. Dit is de *rekenkundige* bron van waarheid.

De app rekent **nooit** met aggregaten (`afstand ÷ tempo + aantalStops ×
stoptijd`). In plaats daarvan wordt eerst een expliciete tijdlijn van
gebeurtenissen en segmenten opgebouwd, en worden alle totalen door iteratie
over die tijdlijn afgeleid. Dit maakt toekomstige features (individuele
stoptijden, tempo per segment, voedings-/drinkmomenten) mogelijk zonder
herontwerp: het optellen-over-de-lijst blijft kloppen waar een snelformule zou
breken.

De tijdlijn wordt niet opgeslagen — hij wordt deterministisch herbouwd uit het
invoermodel bij elke wijziging.

## 1. Frontend stack

| Laag           | Keuze                                  |
| -------------- | -------------------------------------- |
| Build/tooling  | Vite                                   |
| Taal           | TypeScript (strict)                    |
| UI-framework   | React 18                               |
| State          | Zustand (+ persist middleware)         |
| Afgeleide data | Gememoïseerde selectors (`useMemo`)    |
| Styling        | Tailwind CSS                           |
| Validatie      | Zod                                    |
| Tests          | Vitest                                 |
| PDF (later)    | print-CSS / react-to-print            |

## 2. Motivatie

- **Vite + React + TS**: moderne standaard voor een SPA zonder backend, te
  hosten als statische bestanden. Snelle dev-server en build.
- **Zustand boven Redux/Context**: de echte state is klein (enkele velden + een
  lijst stops). Zustand geeft een single store zonder boilerplate; afgeleide
  data komt uit gememoïseerde selectors, zodat sliderbewegingen niet de hele
  boom onnodig re-renderen.
- **Zod**: validatie nu, en herbruikbaar voor later opslaan/laden en
  GPX-import (extern formaat parsen + valideren).
- **Vitest**: de rekenkern is puur en moet volledig getest zijn.
- **Tailwind**: snel responsive bouwen en nette print-/PDF-varianten.

## 3. Componentstructuur

```
<App>
├─ <PlanInputsPanel>      afstand, starttijd
├─ <ParametersPanel>      tempo-slider, stoptijd-slider
├─ <StopsEditor>          stops toevoegen/verwijderen, km-punt per stop
├─ <ResultsSummary>       4 totalen, realtime
└─ <TimelineView>         chronologische tabel (event | km | tijd)
```

Presentatiecomponenten zijn "dom" en krijgen props; alle berekening zit in de
pure domeinlaag.

## 4. State management

De Zustand-store bevat **alléén** het invoermodel (`WalkPlan`) en wordt
automatisch in localStorage bewaard. De tijdlijn en totalen worden afgeleid:

```
timeline = useMemo(() => buildTimeline(plan), [plan])
totals   = useMemo(() => deriveTotals(timeline), [timeline])
```

Omdat `buildTimeline` puur is, is "realtime" vanzelfsprekend: elke wijziging
muteert het plan → selector herberekent → UI update.

## 5. Datamodel

```ts
type StopType  = 'stop' | 'food' | 'drink';
type EventType = 'start' | 'stop' | 'food' | 'drink' | 'finish';

interface StopInput {
  id: string;
  kmPoint: number;
  type: StopType;
  durationMinutesOverride?: number; // TOEKOMST: stoptijd per stop
  paceAfterOverride?: number;       // TOEKOMST: tempo per segment
  label?: string;
}

interface WalkPlan {                 // bewerkbare bron van waarheid
  id: string;
  name: string;
  totalDistanceKm: number;
  startTime: string;                 // "HH:mm"
  defaultPaceKmh: number;            // globaal tempo (MVP)
  defaultStopMinutes: number;        // globale stoptijd (MVP)
  stops: StopInput[];
}

interface Segment {                  // afgeleid
  id: string;
  index: number;
  startKm: number;
  endKm: number;
  distanceKm: number;
  paceKmh: number;
  durationMinutes: number;
}

interface TimelineEvent {            // afgeleid
  id: string;
  type: EventType;
  kmPoint: number;
  arrivalMinutes: number;            // minuten sinds start
  departureMinutes: number;
  refStopId?: string;
}

interface Timeline { events: TimelineEvent[]; segments: Segment[]; }
interface PlanTotals { walkingMinutes: number; stoppedMinutes: number; totalMinutes: number; }
```

Toekomstbestendigheid zit ingebouwd: `type` op stop én event (food/drink/
herinneringen passen erin) en override-velden naast de defaults (individuele
stoptijden en tempo-per-segment zitten al in het model; de MVP-UI vult ze nog
niet).

## 6. Tijdlijnmodel

Een strikt chronologische, afwisselende keten van **segmenten** (tijd verstrijkt
door beweging) en **events** (een moment of een verblijf). Eén stop is intern
één event met twee tijdstippen (`arrivalMinutes`/`departureMinutes`) en levert
in de weergave twee regels op (aankomst/vertrek). `start` en `finish` hebben
`arrival === departure`.

Invarianten: `segments.length === stops.length + 1`; events zijn altijd
`[start, (stop)*, finish]`, gesorteerd op km.

**Tijdsrepresentatie**: de pure tijdlijn rekent in *minuten sinds start*
(floats), niet in klok-`Date`s. Dit vermijdt afrondingsdrift en
tijdzone-/middernachtproblemen in de rekenlaag. De klok-tijd ("HH:mm", met
eventuele dag-offset) wordt alleen bij weergave berekend door de offset bij de
starttijd op te tellen en naar beneden af te kappen op hele minuten (truncatie,
geen afronding — dit reproduceert het verwachte voorbeeld exact).

## 7. Berekeningsarchitectuur

Twee pure functies vormen het hart van de app (geen React, geen DOM, geen
formattering → volledig unit-testbaar en herbruikbaar voor PDF/print/export):

`buildTimeline(plan: WalkPlan): Timeline`

1. Sorteer stops op km-punt.
2. Genereer grenspunten `[0, ...stopKms, totalDistanceKm]`.
3. Bouw een segment tussen elk opeenvolgend paar; resolved tempo =
   `paceAfterOverride ?? defaultPaceKmh`; `durationMinutes = distanceKm / paceKmh × 60`.
4. Loop de keten af met een lopende klok vanaf 0: start-event, per segment de
   klok ophogen tot het volgende event, per stop `departure = arrival + (override ?? defaultStopMinutes)`, finish-event.

`deriveTotals(timeline): PlanTotals`

- `walkingMinutes` = Σ segment-duren
- `stoppedMinutes` = Σ (departure − arrival) over stop-events
- `totalMinutes`   = `finish.arrival − start.departure`

Alles gesommeerd over events/segmenten — nooit via snelformule.

## 8. PDF-export (later)

De tijdlijn is een puur datamodel, dus export is een extra *renderer* van
bestaande afgeleide data, zonder herontwerp:

- Snelste route: `<PrintableTimeline>` + print-CSS (`@media print`). Dekt
  "printvriendelijke planning" én PDF (browser → opslaan als PDF) ineen.
- Pixel-perfect: `@react-pdf/renderer` dat dezelfde `Timeline`/`PlanTotals`
  consumeert.

## 9. Validatie & vastgelegde beslissingen

- Tempo-slider: **0,1 – 10,0 km/u**, stap 0,1. Ondergrens 0,1 voorkomt deling
  door nul / oneindige duur.
- Stoptijd-slider: **0 – 20 min**, stap 1.
- Stops strikt binnen de route: `0 < kmPoint < totalDistanceKm` (grenzen
  verboden, voorkomt nul-lengte segmenten en dubbele rijen met start/finish).
- Geen dubbele stops (dedup op afgeronde km-waarde).
- Geen negatieve waarden.
- Stops automatisch gesorteerd op km-punt.
- Afstand verlagen onder een bestaande stop → die stop wordt als **ongeldig
  gemarkeerd** (niet stilzwijgend verwijderd).
- Plan wordt automatisch lokaal bewaard (localStorage) en overleeft een refresh.

## 10. Risico's & verbeteringen

1. Tempo = 0 → opgelost via ondergrens 0,1 km/u.
2. Stop op grens (0 of einde) → verboden via validatie.
3. Afrondingsdrift → intern floats in minuten, truncatie alleen bij weergave.
4. Floating-point km-stappen / duplicaten → dedup op afgeronde km-waarde.
5. Afstand onder bestaande stop → stop gemarkeerd als ongeldig.
6. Eindtijd over middernacht → weergave toont dag-offset (+1).
7. Verbetering: URL-serialisatie naast localStorage geeft deelbare plannen,
   nog steeds zonder backend.

## Toekomstige uitbreidingen (ontwerp houdt er rekening mee)

Individuele stoptijden · tempo per segment · voedings-/drinkmomenten ·
automatische herinneringen · PDF-export · opslaan/laden van schema's ·
printvriendelijke planning · GPX-/route-integraties.
