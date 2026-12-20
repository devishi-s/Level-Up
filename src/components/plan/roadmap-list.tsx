import { Card } from "@/components/ui";
import { MILESTONE_LABEL } from "@/lib/progress/milestones";
import type { Roadmap, RoadmapItem } from "@/lib/schedule/roadmap";
import type { MilestoneStatus } from "@/types/models";

export function RoadmapList({
  roadmap,
  statusOf,
  onSelect,
  onSelectProject,
}: {
  roadmap: Roadmap;
  statusOf: (milestoneId: string) => MilestoneStatus;
  onSelect: (skillId: string) => void;
  onSelectProject: (projectId: string) => void;
}) {
  const ready = roadmap.items.filter((item) => item.readyNow);
  const later = roadmap.items.filter((item) => !item.readyNow);

  const renderItem = (item: RoadmapItem) => (
    <li key={item.skillId}>
      <button
        type="button"
        onClick={() => onSelect(item.skillId)}
        className="flex w-full items-start justify-between gap-3 rounded-xl border border-ice bg-mist px-4 py-3 text-left transition hover:bg-frost"
      >
        <span className="min-w-0">
          <span className="block font-bold">
            {item.stepNumber}. {item.name}
          </span>
          {item.deferredReason ? (
            <span className="mt-1 block text-xs text-muted">{item.deferredReason}</span>
          ) : item.buildsOn.length > 0 ? (
            <span className="mt-1 block text-xs text-muted">
              Builds on {item.buildsOn.join(", ")}
            </span>
          ) : (
            <span className="mt-1 block text-xs text-muted">Ready to start now</span>
          )}
        </span>
        <span className="shrink-0 text-xs font-bold text-ink">
          {MILESTONE_LABEL[statusOf(item.skillId)]}
        </span>
      </button>
    </li>
  );

  return (
    <div className="flex flex-col gap-4">
      {ready.length > 0 ? (
        <Card>
          <h3 className="text-xl font-extrabold">Start here</h3>
          <p className="mt-1 text-sm text-muted">
            You have everything you need to begin these topics right now.
          </p>
          <ul className="mt-3 grid gap-2">{ready.map(renderItem)}</ul>
        </Card>
      ) : null}

      {later.length > 0 ? (
        <Card>
          <h3 className="text-xl font-extrabold">Up next</h3>
          <p className="mt-1 text-sm text-muted">
            Follow these in order as you finish the topics above.
          </p>
          <ul className="mt-3 grid gap-2">{later.map(renderItem)}</ul>
        </Card>
      ) : null}

      {roadmap.items.length === 0 ? (
        <Card>
          <h3 className="text-xl font-extrabold">All topics covered</h3>
          <p className="mt-1 text-sm text-muted">
            You&apos;ve demonstrated every topic on this path. Finish with your finale project
            below.
          </p>
        </Card>
      ) : null}

      <button
        type="button"
        onClick={() => onSelectProject(roadmap.finale.id)}
        className="lu-card-wine w-full rounded-2xl border border-wine bg-wine p-5 text-left text-cream"
      >
        <span className="block text-xs font-bold uppercase tracking-[0.16em] opacity-80">
          Finale project · {MILESTONE_LABEL[statusOf(roadmap.finale.id)]}
        </span>
        <span className="mt-1 block text-xl font-extrabold">{roadmap.finale.name}</span>
        <span className="mt-2 block text-sm">{roadmap.finale.whatToBuild}</span>
      </button>
    </div>
  );
}
