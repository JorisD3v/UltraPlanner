import { describe, expect, it } from 'vitest';
import { buildTimeline } from './buildTimeline';
import { deriveTotals } from './deriveTotals';
import { toClockTime } from './time';
import { validateStops } from './validation';
import type { WalkPlan } from './types';

function makePlan(overrides: Partial<WalkPlan> = {}): WalkPlan {
  return {
    id: 'plan-1',
    name: 'Test',
    totalDistanceKm: 75,
    startTime: '08:00',
    defaultPaceKmh: 7,
    defaultStopMinutes: 10,
    stops: [
      { id: 's1', kmPoint: 25, type: 'stop' },
      { id: 's2', kmPoint: 50, type: 'stop' },
    ],
    ...overrides,
  };
}

describe('buildTimeline', () => {
  it('reproduces the canonical example (75 km, 7 km/u, 10 min stops)', () => {
    const timeline = buildTimeline(makePlan());
    const clocks = timeline.events.map((e) => ({
      type: e.type,
      km: e.kmPoint,
      arrival: toClockTime('08:00', e.arrivalMinutes).label,
      departure: toClockTime('08:00', e.departureMinutes).label,
    }));

    expect(clocks).toEqual([
      { type: 'start', km: 0, arrival: '08:00', departure: '08:00' },
      { type: 'stop', km: 25, arrival: '11:34', departure: '11:44' },
      { type: 'stop', km: 50, arrival: '15:18', departure: '15:28' },
      { type: 'finish', km: 75, arrival: '19:02', departure: '19:02' },
    ]);
  });

  it('creates one more segment than stops', () => {
    const timeline = buildTimeline(makePlan());
    expect(timeline.segments).toHaveLength(timeline.events.length - 1);
    expect(timeline.segments).toHaveLength(3);
  });

  it('sorts unsorted stops by km point', () => {
    const timeline = buildTimeline(
      makePlan({
        stops: [
          { id: 's2', kmPoint: 50, type: 'stop' },
          { id: 's1', kmPoint: 25, type: 'stop' },
        ],
      }),
    );
    expect(timeline.events.map((e) => e.kmPoint)).toEqual([0, 25, 50, 75]);
  });

  it('ignores out-of-range stops so the timeline stays consistent', () => {
    const timeline = buildTimeline(
      makePlan({
        totalDistanceKm: 40,
        stops: [
          { id: 's1', kmPoint: 25, type: 'stop' },
          { id: 's2', kmPoint: 50, type: 'stop' }, // beyond the route
        ],
      }),
    );
    expect(timeline.events.map((e) => e.kmPoint)).toEqual([0, 25, 40]);
  });

  it('honours per-stop dwell and per-segment pace overrides', () => {
    const timeline = buildTimeline(
      makePlan({
        stops: [{ id: 's1', kmPoint: 25, type: 'stop', durationMinutesOverride: 20, paceAfterOverride: 5 }],
        totalDistanceKm: 50,
      }),
    );
    const stopEvent = timeline.events[1];
    expect(stopEvent.departureMinutes - stopEvent.arrivalMinutes).toBe(20);
    // Segment after the stop uses 5 km/u: 25 km / 5 = 5 h = 300 min.
    expect(timeline.segments[1].durationMinutes).toBeCloseTo(300, 5);
  });
});

describe('deriveTotals', () => {
  it('derives totals by summing over the timeline', () => {
    const totals = deriveTotals(buildTimeline(makePlan()));
    // 75 km / 7 km/u = 642.857 min walking.
    expect(totals.walkingMinutes).toBeCloseTo((75 / 7) * 60, 5);
    expect(totals.stoppedMinutes).toBe(20);
    expect(totals.totalMinutes).toBeCloseTo((75 / 7) * 60 + 20, 5);
  });
});

describe('toClockTime', () => {
  it('reports a day offset past midnight', () => {
    const clock = toClockTime('23:30', 60);
    expect(clock.label).toBe('00:30');
    expect(clock.dayOffset).toBe(1);
  });
});

describe('validateStops', () => {
  it('flags out-of-range and duplicate stops', () => {
    const issues = validateStops(
      [
        { id: 'a', kmPoint: 25, type: 'stop' },
        { id: 'b', kmPoint: 25, type: 'stop' }, // duplicate
        { id: 'c', kmPoint: 80, type: 'stop' }, // out of range
        { id: 'd', kmPoint: 0, type: 'stop' }, // on the start boundary
      ],
      75,
    );
    expect(issues).toEqual([
      { stopId: 'b', reason: 'duplicate', message: expect.any(String) },
      { stopId: 'c', reason: 'out-of-range', message: expect.any(String) },
      { stopId: 'd', reason: 'out-of-range', message: expect.any(String) },
    ]);
  });
});
