import type { MilestoneStatus, ProgressEvent, Project, SkillStatus } from "@/types/models";

export const MILESTONE_STATES: { id: MilestoneStatus; label: string }[] = [
  { id: "not_started", label: "Not started" },
  { id: "learning", label: "Learning" },
  { id: "practised", label: "Practised" },
  { id: "demonstrated", label: "Done" },
];

export const MILESTONE_LABEL: Record<MilestoneStatus, string> = Object.fromEntries(
  MILESTONE_STATES.map((state) => [state.id, state.label]),
) as Record<MilestoneStatus, string>;

export function latestEvent(
  events: ProgressEvent[],
  milestoneId: string,
): ProgressEvent | undefined {
  return events.findLast((event) => event.milestoneId === milestoneId);
}

/** What the student sees: their latest mark, or what the profile already says. */
export function displayStatus(
  events: ProgressEvent[],
  milestoneId: string,
  baseline?: SkillStatus,
): MilestoneStatus {
  const latest = latestEvent(events, milestoneId);
  if (latest) return latest.status;
  if (baseline === "demonstrated") return "demonstrated";
  if (baseline === "in_progress") return "learning";
  return "not_started";
}

/**
 * The status a student's marks impose on the plan. "Not started" means "I don't know
 * this", so it overrides the profile to not found.
 */
export function progressOverride(
  events: ProgressEvent[],
  skillId: string,
): SkillStatus | undefined {
  switch (latestEvent(events, skillId)?.status) {
    case "demonstrated":
      return "demonstrated";
    case "learning":
    case "practised":
      return "in_progress";
    case "not_started":
      return "not_found";
    default:
      return undefined;
  }
}

export function recordProgress(
  events: ProgressEvent[],
  change: {
    milestoneId: string;
    status: MilestoneStatus;
    viaProjectId?: string;
    timestamp: string;
  },
): ProgressEvent[] {
  if (latestEvent(events, change.milestoneId)?.status === change.status) return events;
  const event: ProgressEvent = {
    milestoneId: change.milestoneId,
    status: change.status,
    timestamp: change.timestamp,
  };
  if (change.viaProjectId) event.viaProjectId = change.viaProjectId;
  return [...events, event];
}

/** Marks a project done and every skill it teaches as demonstrated. */
export function completeProject(
  events: ProgressEvent[],
  project: Project,
  timestamp: string,
): ProgressEvent[] {
  let next = recordProgress(events, {
    milestoneId: project.id,
    status: "demonstrated",
    timestamp,
  });
  for (const skillId of project.teachesSkillIds) {
    next = recordProgress(next, {
      milestoneId: skillId,
      status: "demonstrated",
      viaProjectId: project.id,
      timestamp,
    });
  }
  return next;
}

export function demonstratedIds(events: ProgressEvent[]): string[] {
  return [...new Set(events.map((event) => event.milestoneId))]
    .filter((milestoneId) => latestEvent(events, milestoneId)?.status === "demonstrated")
    .sort();
}
