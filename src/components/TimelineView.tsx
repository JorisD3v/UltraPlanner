import type { Timeline, TimelineEvent } from '../domain/types';
import { toClockTime } from '../domain/time';

interface TimelineViewProps {
  timeline: Timeline;
  startTime: string;
}

interface DisplayRow {
  key: string;
  label: string;
  km: number;
  time: string;
}

const STOP_TYPE_LABELS: Record<string, string> = {
  stop: 'stop',
  food: 'eetstop',
  drink: 'drinkstop',
};

function formatTime(startTime: string, offsetMinutes: number): string {
  const clock = toClockTime(startTime, offsetMinutes);
  return clock.dayOffset > 0 ? `${clock.label} (+${clock.dayOffset}d)` : clock.label;
}

function buildRows(timeline: Timeline, startTime: string): DisplayRow[] {
  const rows: DisplayRow[] = [];
  let stopNumber = 0;

  for (const event of timeline.events as TimelineEvent[]) {
    if (event.type === 'start') {
      rows.push({ key: `${event.id}`, label: 'Start', km: event.kmPoint, time: formatTime(startTime, event.arrivalMinutes) });
    } else if (event.type === 'finish') {
      rows.push({ key: `${event.id}`, label: 'Finish', km: event.kmPoint, time: formatTime(startTime, event.arrivalMinutes) });
    } else {
      stopNumber += 1;
      const typeLabel = STOP_TYPE_LABELS[event.type] ?? 'stop';
      rows.push({
        key: `${event.id}-arr`,
        label: `Aankomst ${typeLabel} ${stopNumber}`,
        km: event.kmPoint,
        time: formatTime(startTime, event.arrivalMinutes),
      });
      rows.push({
        key: `${event.id}-dep`,
        label: `Vertrek ${typeLabel} ${stopNumber}`,
        km: event.kmPoint,
        time: formatTime(startTime, event.departureMinutes),
      });
    }
  }

  return rows;
}

export function TimelineView({ timeline, startTime }: TimelineViewProps) {
  const rows = buildRows(timeline, startTime);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Tijdlijn</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-4 font-medium">Event</th>
              <th className="py-2 pr-4 font-medium">KM</th>
              <th className="py-2 font-medium">Tijd</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-slate-100 last:border-0">
                <td className="py-2 pr-4 text-slate-800">{row.label}</td>
                <td className="py-2 pr-4 tabular-nums text-slate-600">{row.km}</td>
                <td className="py-2 font-medium tabular-nums text-slate-900">{row.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
