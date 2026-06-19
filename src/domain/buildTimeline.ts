import type { Segment, StopInput, Timeline, TimelineEvent, WalkPlan } from './types';

/**
 * Build the full timeline (segments + events) from a plan.
 *
 * This is the single source of truth for all calculations. It never uses
 * aggregate shortcuts; every total is later derived by iterating the result.
 *
 * Only stops that lie strictly within the route (0 < km < totalDistance) are
 * included. Out-of-range stops are reported separately by the validation layer
 * and ignored here so the timeline always stays consistent.
 */
export function buildTimeline(plan: WalkPlan): Timeline {
  const usableStops = plan.stops
    .filter((stop) => stop.kmPoint > 0 && stop.kmPoint < plan.totalDistanceKm)
    .slice()
    .sort((a, b) => a.kmPoint - b.kmPoint);

  const boundaries = [0, ...usableStops.map((s) => s.kmPoint), plan.totalDistanceKm];

  const segments: Segment[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const startKm = boundaries[i];
    const endKm = boundaries[i + 1];
    // Segment 0 runs before any stop; segment i (i>0) follows usableStops[i-1].
    const precedingStop: StopInput | undefined = i === 0 ? undefined : usableStops[i - 1];
    const paceKmh = precedingStop?.paceAfterOverride ?? plan.defaultPaceKmh;
    const distanceKm = endKm - startKm;
    const durationMinutes = paceKmh > 0 ? (distanceKm / paceKmh) * 60 : 0;
    segments.push({
      id: `segment-${i}`,
      index: i,
      startKm,
      endKm,
      distanceKm,
      paceKmh,
      durationMinutes,
    });
  }

  const events: TimelineEvent[] = [];
  let clock = 0; // minutes since start

  events.push({
    id: 'event-start',
    type: 'start',
    kmPoint: 0,
    arrivalMinutes: 0,
    departureMinutes: 0,
  });

  for (let i = 0; i < usableStops.length; i++) {
    clock += segments[i].durationMinutes;
    const stop = usableStops[i];
    const dwell = stop.durationMinutesOverride ?? plan.defaultStopMinutes;
    const arrivalMinutes = clock;
    const departureMinutes = clock + dwell;
    clock = departureMinutes;
    events.push({
      id: `event-${stop.id}`,
      type: stop.type,
      kmPoint: stop.kmPoint,
      arrivalMinutes,
      departureMinutes,
      refStopId: stop.id,
    });
  }

  clock += segments[segments.length - 1].durationMinutes;
  events.push({
    id: 'event-finish',
    type: 'finish',
    kmPoint: plan.totalDistanceKm,
    arrivalMinutes: clock,
    departureMinutes: clock,
  });

  return { events, segments };
}
