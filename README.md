# UltraPlanner

Frontend-only single-page app voor het plannen van ultra-endurance wandelingen.
Berekent realtime de totale duur, eindtijd en een volledige chronologische
tijdlijn op basis van afstand, wandeltempo, stops en starttijd.

Zie [`DESIGN.md`](./DESIGN.md) voor het technisch ontwerp en de
architectuurkeuzes.

## Stack

Vite · React 18 · TypeScript · Zustand · Zod · Tailwind CSS · Vitest

## Architectuur in één zin

`WalkPlan` (invoer) is de bewerkbare bron van waarheid; de tijdlijn
(`buildTimeline`) is een pure afgeleide projectie waaruit alle totalen worden
gesommeerd — nooit via een snelformule.

## Commands

```bash
npm install      # dependencies installeren
npm run dev      # dev-server
npm run test     # rekenkern testen (Vitest)
npm run typecheck
npm run build    # productie-build
npm run preview  # build lokaal bekijken
```

Het plan wordt automatisch in `localStorage` bewaard en overleeft een refresh.
