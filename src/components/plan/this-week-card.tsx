import { Card } from "@/components/ui";
import { formatShortDate } from "@/lib/schedule/pace";
import type { ScheduledLevel } from "@/lib/schedule/scheduler";

export function ThisWeekCard({ level }: { level: ScheduledLevel | null }) {
  if (!level) {
    return (
      <Card>
        <h2 className="text-2xl font-extrabold">This week&apos;s Level</h2>
        <p className="mt-2 text-sm">
          Your break is complete. Your after-the-break lane is ready when you are.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-extrabold">
          This week&apos;s Level · Level {level.levelNumber}
        </h2>
        <p className="text-sm text-muted">
          {formatShortDate(level.weekStart)} – {formatShortDate(level.weekEnd)}
        </p>
      </div>
      <p className="mt-1 text-sm">
        {level.hoursUsed} of {level.hoursCapacity} hours planned
      </p>
      <ul className="mt-3 grid gap-2">
        {level.tasks.map((task) => (
          <li
            key={`${task.milestoneId}-${task.part?.index ?? 1}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-ice bg-mist px-3 py-2"
          >
            <span className="font-bold">
              {task.kind === "finale" ? `Finale: ${task.name}` : task.name}
            </span>
            <span className="shrink-0 text-sm text-muted">{task.hours} h</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
