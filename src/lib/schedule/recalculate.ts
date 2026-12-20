import type { ValidBreakPlan } from "@/lib/schedule/breakPlan";
import type { Schedule } from "@/lib/schedule/scheduler";

export interface PlanSnapshot {
  breakPlan: ValidBreakPlan;
  completedSkillIds: string[];
  schedule: Schedule;
}

interface Position {
  name: string;
  level: number | null;
}

function positions(schedule: Schedule): Map<string, Position> {
  const map = new Map<string, Position>();
  for (const level of schedule.levels) {
    for (const task of level.tasks) {
      if (task.kind === "skill" && !map.has(task.milestoneId)) {
        map.set(task.milestoneId, { name: task.name, level: level.levelNumber });
      }
    }
  }
  for (const item of schedule.afterBreak) {
    map.set(item.skillId, { name: item.name, level: null });
  }
  return map;
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function describeCause(
  previous: PlanSnapshot,
  next: PlanSnapshot,
  nameOf: (skillId: string) => string,
  fallbackCause = "your plan was refreshed",
): string {
  const causes: string[] = [];
  const before = previous.breakPlan;
  const after = next.breakPlan;

  if (after.hoursPerWeek !== before.hoursPerWeek) {
    causes.push(`you now have ${plural(after.hoursPerWeek, "hour")} a week`);
  }
  if (after.numberOfWeeks !== before.numberOfWeeks) {
    causes.push(`your break is now ${plural(after.numberOfWeeks, "week")}`);
  } else if (
    after.startDate !== before.startDate ||
    after.endDate !== before.endDate
  ) {
    causes.push("your break dates changed");
  }
  if (
    after.hoursPerWeek === before.hoursPerWeek &&
    after.numberOfWeeks === before.numberOfWeeks
  ) {
    const changed = after.hoursByWeek
      .map((hours, index) => ({ hours, index }))
      .filter(({ hours, index }) => hours !== before.hoursByWeek[index]);
    if (changed.length === 1) {
      const { hours, index } = changed[0];
      causes.push(`Level ${index + 1} now has ${plural(hours, "hour")}`);
    } else if (changed.length > 1) {
      causes.push("your weekly hours changed");
    }
  }

  const finished = next.completedSkillIds.filter(
    (skillId) => !previous.completedSkillIds.includes(skillId),
  );
  const reopened = previous.completedSkillIds.filter(
    (skillId) => !next.completedSkillIds.includes(skillId),
  );
  if (finished.length > 0) {
    causes.push(`you finished ${joinNames(finished.map(nameOf))}`);
  }
  if (reopened.length > 0) {
    causes.push(`${joinNames(reopened.map(nameOf))} is back on your list`);
  }

  return causes.length > 0 ? joinNames(causes) : fallbackCause;
}

export function summarizeChanges(
  previous: PlanSnapshot,
  next: PlanSnapshot,
  fallbackCause?: string,
): string[] {
  const before = positions(previous.schedule);
  const after = positions(next.schedule);
  const nameOf = (skillId: string) =>
    after.get(skillId)?.name ?? before.get(skillId)?.name ?? skillId;
  const cause = describeCause(previous, next, nameOf, fallbackCause);
  const lines: string[] = [];

  for (const [skillId, now] of after) {
    const was = before.get(skillId);
    if (!was) {
      lines.push(
        now.level === null
          ? `${now.name} joined the after-the-break lane because ${cause}.`
          : `${now.name} joined Level ${now.level} because ${cause}.`,
      );
      continue;
    }
    if (was.level === now.level) continue;
    if (now.level === null) {
      lines.push(`${now.name} moved to after the break because ${cause}.`);
    } else if (was.level === null) {
      lines.push(`${now.name} moved into Level ${now.level} because ${cause}.`);
    } else {
      lines.push(`${now.name} moved to Level ${now.level} because ${cause}.`);
    }
  }

  const leftPlan = [...before.keys()]
    .filter((skillId) => !after.has(skillId))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  for (const skillId of leftPlan) {
    lines.push(
      next.completedSkillIds.includes(skillId)
        ? `${nameOf(skillId)} is done, so it left the plan.`
        : `${nameOf(skillId)} left the plan because ${cause}.`,
    );
  }

  const finaleBefore = previous.schedule.finale;
  const finaleAfter = next.schedule.finale;
  if (finaleAfter.projectId !== finaleBefore.projectId) {
    lines.push(`Your finale is now “${finaleAfter.name}” because ${cause}.`);
  } else if (finaleAfter.hours !== finaleBefore.hours) {
    lines.push(
      `Your finale now has ${plural(finaleAfter.hours, "hour")} because ${cause}.`,
    );
  }

  return lines.length > 0 ? lines : ["Nothing moved. Your plan already fits."];
}
