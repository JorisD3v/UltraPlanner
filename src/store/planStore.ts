import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StopType, WalkPlan } from '../domain/types';
import { clampPace, clampStopMinutes, isValidPlan } from '../domain/validation';

function createId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function createDefaultPlan(): WalkPlan {
  return {
    id: createId(),
    name: 'Mijn wandeling',
    totalDistanceKm: 75,
    startTime: '08:00',
    defaultPaceKmh: 7,
    defaultStopMinutes: 10,
    stops: [
      { id: createId(), kmPoint: 25, type: 'stop' },
      { id: createId(), kmPoint: 50, type: 'stop' },
    ],
  };
}

interface PlanState {
  plan: WalkPlan;
  setDistance: (km: number) => void;
  setStartTime: (time: string) => void;
  setPace: (kmh: number) => void;
  setStopMinutes: (minutes: number) => void;
  addStop: () => void;
  removeStop: (id: string) => void;
  updateStopKm: (id: string, km: number) => void;
  updateStopType: (id: string, type: StopType) => void;
  resetPlan: () => void;
}

/** Suggest a km point for a new stop: the midpoint of the largest free gap. */
function suggestStopKm(plan: WalkPlan): number {
  const points = [0, ...plan.stops.map((s) => s.kmPoint), plan.totalDistanceKm].sort((a, b) => a - b);
  let bestGap = -1;
  let bestKm = plan.totalDistanceKm / 2;
  for (let i = 0; i < points.length - 1; i++) {
    const gap = points[i + 1] - points[i];
    if (gap > bestGap) {
      bestGap = gap;
      bestKm = (points[i] + points[i + 1]) / 2;
    }
  }
  return Math.round(bestKm * 10) / 10;
}

export const usePlanStore = create<PlanState>()(
  persist(
    (set) => ({
      plan: createDefaultPlan(),

      setDistance: (km) =>
        set((state) => ({
          plan: { ...state.plan, totalDistanceKm: Math.max(0, km) },
        })),

      setStartTime: (time) => set((state) => ({ plan: { ...state.plan, startTime: time } })),

      setPace: (kmh) => set((state) => ({ plan: { ...state.plan, defaultPaceKmh: clampPace(kmh) } })),

      setStopMinutes: (minutes) =>
        set((state) => ({ plan: { ...state.plan, defaultStopMinutes: clampStopMinutes(minutes) } })),

      addStop: () =>
        set((state) => ({
          plan: {
            ...state.plan,
            stops: [
              ...state.plan.stops,
              { id: createId(), kmPoint: suggestStopKm(state.plan), type: 'stop' },
            ],
          },
        })),

      removeStop: (id) =>
        set((state) => ({
          plan: { ...state.plan, stops: state.plan.stops.filter((s) => s.id !== id) },
        })),

      updateStopKm: (id, km) =>
        set((state) => ({
          plan: {
            ...state.plan,
            stops: state.plan.stops.map((s) => (s.id === id ? { ...s, kmPoint: Math.max(0, km) } : s)),
          },
        })),

      updateStopType: (id, type) =>
        set((state) => ({
          plan: {
            ...state.plan,
            stops: state.plan.stops.map((s) => (s.id === id ? { ...s, type } : s)),
          },
        })),

      resetPlan: () => set({ plan: createDefaultPlan() }),
    }),
    {
      name: 'ultraplanner-plan',
      version: 1,
      merge: (persisted, current) => {
        const candidate = (persisted as { state?: { plan?: unknown } } | undefined)?.state?.plan;
        if (isValidPlan(candidate)) {
          return { ...current, plan: candidate };
        }
        return current;
      },
    },
  ),
);
