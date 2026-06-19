import { usePlanStore } from '../store/planStore';
import { PACE_MAX, PACE_MIN, PACE_STEP, STOP_MAX, STOP_MIN, STOP_STEP } from '../domain/validation';

export function ParametersPanel() {
  const plan = usePlanStore((s) => s.plan);
  const setPace = usePlanStore((s) => s.setPace);
  const setStopMinutes = usePlanStore((s) => s.setStopMinutes);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Parameters</h2>

      <div className="mb-6">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-sm font-medium text-slate-600">Wandeltempo</span>
          <span className="text-sm font-semibold text-sky-700">{plan.defaultPaceKmh.toFixed(1)} km/u</span>
        </div>
        <input
          type="range"
          min={PACE_MIN}
          max={PACE_MAX}
          step={PACE_STEP}
          value={plan.defaultPaceKmh}
          onChange={(e) => setPace(Number(e.target.value))}
          className="w-full accent-sky-600"
        />
      </div>

      <div>
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-sm font-medium text-slate-600">Stoptijd</span>
          <span className="text-sm font-semibold text-sky-700">{plan.defaultStopMinutes} min</span>
        </div>
        <input
          type="range"
          min={STOP_MIN}
          max={STOP_MAX}
          step={STOP_STEP}
          value={plan.defaultStopMinutes}
          onChange={(e) => setStopMinutes(Number(e.target.value))}
          className="w-full accent-sky-600"
        />
      </div>
    </section>
  );
}
