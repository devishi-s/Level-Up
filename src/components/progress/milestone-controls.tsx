import { MILESTONE_STATES } from "@/lib/progress/milestones";
import type { MilestoneStatus } from "@/types/models";

export function MilestoneControls({
  status,
  onChange,
}: {
  status: MilestoneStatus;
  onChange: (status: MilestoneStatus) => void;
}) {
  return (
    <div role="group" aria-label="Where you are with this" className="flex flex-wrap gap-2">
      {MILESTONE_STATES.map((state) => {
        const chosen = state.id === status;
        return (
          <button
            key={state.id}
            type="button"
            aria-pressed={chosen}
            onClick={() => onChange(state.id)}
            className={`rounded-full border px-3 py-1 text-sm font-bold ${
              chosen ? "border-ink bg-ink text-cream" : "border-ice bg-cream text-ink"
            }`}
          >
            {state.label}
          </button>
        );
      })}
    </div>
  );
}
