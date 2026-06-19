import type { PlanTotals, Timeline } from './types';

/**
 * Derive all totals from the timeline by iterating over events and segments.
 * Never computed via aggregate formulas.
 */
export function deriveTotals(timeline: Timeline): PlanTotals {
  const walkingMinutes = timeline.segments.reduce((sum, seg) => sum + seg.durationMinutes, 0);

  const stoppedMinutes = timeline.events
    .filter((e) => e.type !== 'start' && e.type !== 'finish')
    .reduce((sum, e) => sum + (e.departureMinutes - e.arrivalMinutes), 0);

  const start = timeline.events[0];
  const finish = timeline.events[timeline.events.length - 1];
  const totalMinutes = finish.arrivalMinutes - start.departureMinutes;

  return { walkingMinutes, stoppedMinutes, totalMinutes };
}
