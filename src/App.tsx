import { usePlanStore } from './store/planStore';
import { useDerivedPlan } from './hooks/useDerivedPlan';
import { PlanInputsPanel } from './components/PlanInputsPanel';
import { ParametersPanel } from './components/ParametersPanel';
import { StopsEditor } from './components/StopsEditor';
import { ResultsSummary } from './components/ResultsSummary';
import { TimelineView } from './components/TimelineView';

export default function App() {
  const plan = usePlanStore((s) => s.plan);
  const resetPlan = usePlanStore((s) => s.resetPlan);
  const { timeline, totals, issuesByStopId } = useDerivedPlan(plan);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">UltraPlanner</h1>
            <p className="text-sm text-slate-600">Plan je ultra-endurance wandeling.</p>
          </div>
          <button
            type="button"
            onClick={resetPlan}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:border-slate-400"
          >
            Reset
          </button>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <PlanInputsPanel />
            <ParametersPanel />
            <StopsEditor issuesByStopId={issuesByStopId} />
          </div>

          <div className="flex flex-col gap-6">
            <ResultsSummary totals={totals} timeline={timeline} startTime={plan.startTime} />
            <TimelineView timeline={timeline} startTime={plan.startTime} />
          </div>
        </div>
      </div>
    </div>
  );
}
