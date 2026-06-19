export type StopType = 'stop' | 'food' | 'drink';

export type EventType = 'start' | 'stop' | 'food' | 'drink' | 'finish';

/** A user-editable stop. Override fields are reserved for future features. */
export interface StopInput {
  id: string;
  kmPoint: number;
  type: StopType;
  /** Future: per-stop dwell time. Falls back to plan.defaultStopMinutes. */
  durationMinutesOverride?: number;
  /** Future: pace of the segment following this stop. Falls back to plan.defaultPaceKmh. */
  paceAfterOverride?: number;
  label?: string;
}

/** The editable source of truth. */
export interface WalkPlan {
  id: string;
  name: string;
  totalDistanceKm: number;
  startTime: string; // "HH:mm"
  defaultPaceKmh: number;
  defaultStopMinutes: number;
  stops: StopInput[];
}

/** Derived: a stretch walked between two events. */
export interface Segment {
  id: string;
  index: number;
  startKm: number;
  endKm: number;
  distanceKm: number;
  paceKmh: number;
  durationMinutes: number;
}

/** Derived: a moment or dwell on the timeline. Times are minutes since start. */
export interface TimelineEvent {
  id: string;
  type: EventType;
  kmPoint: number;
  arrivalMinutes: number;
  departureMinutes: number;
  refStopId?: string;
}

export interface Timeline {
  events: TimelineEvent[];
  segments: Segment[];
}

export interface PlanTotals {
  walkingMinutes: number;
  stoppedMinutes: number;
  totalMinutes: number;
}
