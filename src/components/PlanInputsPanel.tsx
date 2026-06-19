import { usePlanStore } from '../store/planStore';

export function PlanInputsPanel() {
  const plan = usePlanStore((s) => s.plan);
  const setDistance = usePlanStore((s) => s.setDistance);
  const setStartTime = usePlanStore((s) => s.setStartTime);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Invoer</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600">Totale afstand (km)</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={plan.totalDistanceKm}
            onChange={(e) => setDistance(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-slate-600">Starttijd</span>
          <input
            type="time"
            value={plan.startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </label>
      </div>
    </section>
  );
}
