import { usePlanStore } from '../store/planStore';
import type { StopIssue } from '../domain/validation';

interface StopsEditorProps {
  issuesByStopId: Map<string, StopIssue>;
}

export function StopsEditor({ issuesByStopId }: StopsEditorProps) {
  const plan = usePlanStore((s) => s.plan);
  const addStop = usePlanStore((s) => s.addStop);
  const removeStop = usePlanStore((s) => s.removeStop);
  const updateStopKm = usePlanStore((s) => s.updateStopKm);

  // Display sorted by km, matching the timeline ordering.
  const sortedStops = [...plan.stops].sort((a, b) => a.kmPoint - b.kmPoint);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">Stops</h2>
        <button
          type="button"
          onClick={addStop}
          className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-700"
        >
          + Stop toevoegen
        </button>
      </div>

      {sortedStops.length === 0 ? (
        <p className="text-sm text-slate-500">Nog geen stops. Voeg er een toe om pauzes in te plannen.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sortedStops.map((stop, index) => {
            const issue = issuesByStopId.get(stop.id);
            return (
              <li key={stop.id} className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <span className="w-16 text-sm text-slate-500">Stop {index + 1}</span>
                  <label className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={stop.kmPoint}
                      onChange={(e) => updateStopKm(stop.id, Number(e.target.value))}
                      className={`w-28 rounded-lg border px-3 py-1.5 text-slate-900 focus:outline-none focus:ring-1 ${
                        issue
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                          : 'border-slate-300 focus:border-sky-500 focus:ring-sky-500'
                      }`}
                    />
                    <span className="text-sm text-slate-500">km</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeStop(stop.id)}
                    className="ml-auto rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-600 hover:border-red-400 hover:text-red-600"
                    aria-label={`Stop ${index + 1} verwijderen`}
                  >
                    Verwijder
                  </button>
                </div>
                {issue && <p className="pl-16 text-xs text-red-600">{issue.message}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
