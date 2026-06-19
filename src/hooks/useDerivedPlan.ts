import { useMemo } from 'react';
import { buildTimeline } from '../domain/buildTimeline';
import { deriveTotals } from '../domain/deriveTotals';
import { validateStops, type StopIssue } from '../domain/validation';
import type { PlanTotals, Timeline, WalkPlan } from '../domain/types';

export interface DerivedPlan {
  timeline: Timeline;
  totals: PlanTotals;
  issues: StopIssue[];
  issuesByStopId: Map<string, StopIssue>;
}

/**
 * Derive the timeline, totals and validation issues from the plan. Pure and
 * memoised: any change to the plan recomputes everything for realtime updates.
 */
export function useDerivedPlan(plan: WalkPlan): DerivedPlan {
  return useMemo(() => {
    const timeline = buildTimeline(plan);
    const totals = deriveTotals(timeline);
    const issues = validateStops(plan.stops, plan.totalDistanceKm);
    const issuesByStopId = new Map(issues.map((issue) => [issue.stopId, issue]));
    return { timeline, totals, issues, issuesByStopId };
  }, [plan]);
}
