import { Button, Card } from "@/components/ui";
import { formatShortDate } from "@/lib/schedule/pace";
import type { FinalePlacement, ScheduledLevel } from "@/lib/schedule/scheduler";

export function LevelCard({
  level,
  finale,
  onSelect,
  onDone,
}: {
  level: ScheduledLevel;
  finale: FinalePlacement;
  onSelect: (skillId: string) => void;
  onDone: (skillId: string) => void;
}) {
  const skillTasks = level.tasks.filter((task) => task.kind === "skill");

  return (
    <Card className="h-full">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-extrabold">Level {level.levelNumber}</h3>
        <p className="text-sm text-muted">
          {formatShortDate(level.weekStart)} – {formatShortDate(level.weekEnd)}
        </p>
      </div>
      <p className="mt-1 text-sm">
        {level.hoursUsed} of {level.hoursCapacity} hours
      </p>

      <ul className="mt-3 grid gap-2">
        {level.tasks.map((task) =>
          task.kind === "finale" ? (
            <li
              key={`finale-${task.milestoneId}`}
              className="lu-card-wine rounded-xl border border-wine bg-wine p-3 text-cream"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] opacity-80">
                Finale project · {task.hours} h
              </p>
              <p className="mt-1 font-bold">{finale.name}</p>
              <p className="mt-1 text-sm">{finale.description}</p>
              {finale.note ? <p className="mt-1 text-sm">{finale.note}</p> : null}
            </li>
          ) : (
            <li
              key={`${task.milestoneId}-${task.part?.index ?? 1}`}
              className="flex items-start justify-between gap-3 rounded-xl border border-ice bg-mist px-3 py-2"
            >
              <button
                type="button"
                className="min-w-0 text-left"
                onClick={() => onSelect(task.milestoneId)}
              >
                <span className="font-bold">{task.name}</span>
                {task.part ? (
                  <span className="text-xs text-muted">
                    {" "}
                    · part {task.part.index} of {task.part.total}
                  </span>
                ) : null}
                {task.note && task.part?.index === 1 ? (
                  <span className="mt-1 block text-xs text-muted">{task.note}</span>
                ) : null}
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-sm text-muted">{task.hours} h</span>
                {!task.part || task.part.index === task.part.total ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-3 py-1 text-xs"
                    onClick={() => onDone(task.milestoneId)}
                  >
                    Done
                  </Button>
                ) : null}
              </div>
            </li>
          ),
        )}
      </ul>

      {skillTasks.length === 0 && !level.isFinaleLevel ? (
        <p className="mt-3 text-sm text-muted">A free week. Rest, or revisit earlier work.</p>
      ) : null}
    </Card>
  );
}
