import type { PlanTotals, Timeline } from '../domain/types';
import { formatDuration, toClockTime } from '../domain/time';

interface ResultsSummaryProps {
  totals: PlanTotals;
  timeline: Timeline;
  startTime: string;
}

export function ResultsSummary({ totals, timeline, startTime }: ResultsSummaryProps) {
  const finish = timeline.events[timeline.events.length - 1];
  const finishClock = toClockTime(startTime, finish.arrivalMinutes);
  const finishLabel =
    finishClock.dayOffset > 0 ? `${finishClock.label} (+${finishClock.dayOffset}d)` : finishClock.label;

  const cards: { label: string; value: string }[] = [
    { label: 'Totale wandeltijd', value: formatDuration(totals.walkingMinutes) },
    { label: 'Totale stoptijd', value: formatDuration(totals.stoppedMinutes) },
    { label: 'Totale duur', value: formatDuration(totals.totalMinutes) },
    { label: 'Verwachte eindtijd', value: finishLabel },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{card.label}</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{card.value}</div>
        </div>
      ))}
    </section>
  );
}
