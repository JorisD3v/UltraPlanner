import { z } from 'zod';
import type { StopInput, WalkPlan } from './types';

export const PACE_MIN = 0.1;
export const PACE_MAX = 10;
export const PACE_STEP = 0.1;

export const STOP_MIN = 0;
export const STOP_MAX = 20;
export const STOP_STEP = 1;

/** Round a km value to one decimal for duplicate detection. */
export function roundKm(km: number): number {
  return Math.round(km * 10) / 10;
}

export const stopInputSchema = z.object({
  id: z.string(),
  kmPoint: z.number().nonnegative(),
  type: z.enum(['stop', 'food', 'drink']),
  durationMinutesOverride: z.number().nonnegative().optional(),
  paceAfterOverride: z.number().min(PACE_MIN).max(PACE_MAX).optional(),
  label: z.string().optional(),
});

export const walkPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  totalDistanceKm: z.number().positive(),
  startTime: z.string().regex(/^\d{1,2}:\d{2}$/),
  defaultPaceKmh: z.number().min(PACE_MIN).max(PACE_MAX),
  defaultStopMinutes: z.number().min(STOP_MIN).max(STOP_MAX),
  stops: z.array(stopInputSchema),
});

export type StopIssueReason = 'out-of-range' | 'duplicate';

export interface StopIssue {
  stopId: string;
  reason: StopIssueReason;
  message: string;
}

/**
 * Validate stops against the route. A stop is invalid when it lies on or
 * outside the route boundaries (strictly 0 < km < total) or duplicates another
 * stop's km point (compared at one-decimal precision).
 */
export function validateStops(stops: StopInput[], totalDistanceKm: number): StopIssue[] {
  const issues: StopIssue[] = [];
  const seen = new Map<number, string>();

  for (const stop of stops) {
    if (!(stop.kmPoint > 0 && stop.kmPoint < totalDistanceKm)) {
      issues.push({
        stopId: stop.id,
        reason: 'out-of-range',
        message: `Stop op ${stop.kmPoint} km valt buiten de route (0–${totalDistanceKm} km).`,
      });
      continue;
    }
    const key = roundKm(stop.kmPoint);
    if (seen.has(key)) {
      issues.push({
        stopId: stop.id,
        reason: 'duplicate',
        message: `Dubbele stop op ${key} km.`,
      });
    } else {
      seen.set(key, stop.id);
    }
  }

  return issues;
}

/** Clamp a pace value to the allowed slider range. */
export function clampPace(value: number): number {
  if (Number.isNaN(value)) return PACE_MIN;
  return Math.min(PACE_MAX, Math.max(PACE_MIN, value));
}

/** Clamp a stop duration to the allowed slider range. */
export function clampStopMinutes(value: number): number {
  if (Number.isNaN(value)) return STOP_MIN;
  return Math.min(STOP_MAX, Math.max(STOP_MIN, Math.round(value)));
}

export function isValidPlan(plan: unknown): plan is WalkPlan {
  return walkPlanSchema.safeParse(plan).success;
}
