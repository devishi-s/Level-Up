import { Card, ProgressBar } from "@/components/ui";
import { demonstratedIds, latestEvent } from "@/lib/progress/milestones";
import { formatShortDate } from "@/lib/schedule/pace";
import type { ProgressEvent } from "@/types/models";

export function ProgressPanel({
  events,
  plannedCount,
  nameOf,
  isProject,
  canOpen,
  onOpen,
}: {
  events: ProgressEvent[];
  plannedCount: number;
  nameOf: (milestoneId: string) => string;
  isProject: (milestoneId: string) => boolean;
  canOpen: (milestoneId: string) => boolean;
  onOpen: (milestoneId: string) => void;
}) {
  const completed = demonstratedIds(events)
    .map((milestoneId) => ({
      milestoneId,
      at: latestEvent(events, milestoneId)?.timestamp ?? "",
    }))
    .sort((a, b) => a.at.localeCompare(b.at));
  const completedProjects = completed.filter((item) => isProject(item.milestoneId));
  const completedSkills = completed.filter((item) => !isProject(item.milestoneId));
  const history = events.filter(
    (event) => event.status === "demonstrated" && !isProject(event.milestoneId),
  );

  return (
    <Card>
      <h2 className="text-2xl font-extrabold">Your progress</h2>
      <div className="mt-4">
        <ProgressBar
          completed={completed.length}
          total={completed.length + plannedCount}
          label="Milestones completed this break"
        />
      </div>

      <h3 className="mt-6 text-lg font-extrabold">Completed projects</h3>
      {completedProjects.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Mark a project complete, and it shows up here.
        </p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {completedProjects.map(({ milestoneId, at }) => (
            <li key={milestoneId} className="rounded-xl border border-ice bg-mist px-3 py-2">
              {canOpen(milestoneId) ? (
                <button
                  type="button"
                  className="font-bold underline-offset-4 hover:underline"
                  onClick={() => onOpen(milestoneId)}
                >
                  {nameOf(milestoneId)}
                </button>
              ) : (
                <span className="font-bold">{nameOf(milestoneId)}</span>
              )}
              {at ? (
                <span className="text-xs text-muted">
                  {" "}
                  · {formatShortDate(at.slice(0, 10))}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 text-lg font-extrabold">Completed skills</h3>
      {completedSkills.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Mark a topic as Done in your plan, and it shows up here.
        </p>
      ) : (
        <ul className="mt-2 grid gap-2">
          {completedSkills.map(({ milestoneId, at }) => (
            <li key={milestoneId} className="rounded-xl border border-ice bg-mist px-3 py-2">
              {canOpen(milestoneId) ? (
                <button
                  type="button"
                  className="font-bold underline-offset-4 hover:underline"
                  onClick={() => onOpen(milestoneId)}
                >
                  {nameOf(milestoneId)}
                </button>
              ) : (
                <span className="font-bold">{nameOf(milestoneId)}</span>
              )}
              {at ? (
                <span className="text-xs text-muted">
                  {" "}
                  · {formatShortDate(at.slice(0, 10))}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 text-lg font-extrabold">Newly demonstrated skills</h3>
      {history.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Your first one will appear here.</p>
      ) : (
        <ol className="mt-2 grid gap-1 text-sm">
          {history.map((event) => (
            <li key={`${event.milestoneId}-${event.timestamp}`}>
              <span className="text-muted">{formatShortDate(event.timestamp.slice(0, 10))} · </span>
              <span className="font-bold">{nameOf(event.milestoneId)}</span>
              {event.viaProjectId ? ` · through ${nameOf(event.viaProjectId)}` : ""}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
