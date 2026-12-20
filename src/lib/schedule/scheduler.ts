import type { WeekSlot } from "@/lib/schedule/breakPlan";
import type { Dependency, FinaleProject, Skill, WeeklyLevel } from "@/types/models";

export interface ScheduleCandidate {
  skillId: string;
  name: string;
}

export interface ScheduleInput {
  ranked: ScheduleCandidate[];
  skills: Skill[];
  dependencies: Dependency[];
  acquiredSkillIds: string[];
  weeks: WeekSlot[];
  finaleOptions: FinaleProject[];
}

export interface ScheduledTask {
  milestoneId: string;
  name: string;
  hours: number;
  kind: "skill" | "finale";
  part?: { index: number; total: number };
  note?: string;
}

export interface ScheduledLevel extends WeeklyLevel {
  tasks: ScheduledTask[];
  isFinaleLevel: boolean;
}

export interface FinalePlacement {
  projectId: string;
  name: string;
  description: string;
  hours: number;
  fullHours: number;
  shrunk: boolean;
  note?: string;
}

export interface AfterBreakItem {
  skillId: string;
  name: string;
  effortHours?: number;
  reason: string;
  needsEstimate: boolean;
}

export interface Schedule {
  levels: ScheduledLevel[];
  finale: FinalePlacement;
  afterBreak: AfterBreakItem[];
  totalCapacity: number;
  hoursScheduled: number;
}

interface Placement {
  startWeek: number;
  endWeek: number;
}

export function buildSchedule(input: ScheduleInput): Schedule {
  if (input.weeks.length === 0) {
    throw new Error("A schedule needs at least one week.");
  }
  if (input.finaleOptions.length === 0) {
    throw new Error("A schedule needs at least one finale project option.");
  }

  for (const option of input.finaleOptions) {
    const attempt = scheduleWithFinale(input, option);
    if (attempt.finaleReady) {
      return attempt.schedule;
    }
  }

  const fallback = input.finaleOptions[input.finaleOptions.length - 1];
  return scheduleWithFinale(input, fallback).schedule;
}

function scheduleWithFinale(
  input: ScheduleInput,
  option: FinaleProject,
): { schedule: Schedule; finaleReady: boolean } {
  const weeks = input.weeks;
  const lastWeek = weeks.length - 1;
  const remaining = weeks.map((week) => week.hoursCapacity);
  const tasksByWeek: ScheduledTask[][] = weeks.map(() => []);

  const lastCapacity = remaining[lastWeek];
  const finaleHours = Math.min(option.effortHours, lastCapacity);
  const shrunk = finaleHours < option.effortHours;
  remaining[lastWeek] -= finaleHours;

  const skillById = new Map(input.skills.map((skill) => [skill.id, skill]));
  const acquired = new Set(input.acquiredSkillIds);
  const seen = new Set<string>();
  const candidates = input.ranked.filter((item) => {
    if (acquired.has(item.skillId) || seen.has(item.skillId)) return false;
    seen.add(item.skillId);
    return true;
  });
  const rankIndex = new Map(candidates.map((item, index) => [item.skillId, index]));

  const afterBreak = new Map<string, AfterBreakItem>();
  const placed = new Map<string, Placement>();
  const pending: ScheduleCandidate[] = [];

  for (const item of candidates) {
    const effort = skillById.get(item.skillId)?.effortHours;
    if (typeof effort !== "number" || !(effort > 0)) {
      afterBreak.set(item.skillId, {
        skillId: item.skillId,
        name: item.name,
        reason: "Needs an effort estimate in the skill graph before it can be scheduled.",
        needsEstimate: true,
      });
    } else {
      pending.push(item);
    }
  }

  const requiredEdges = input.dependencies.filter((edge) => !edge.optional);
  const nameOf = (skillId: string) =>
    skillById.get(skillId)?.name ?? skillId;

  while (pending.length > 0) {
    let picked: { index: number; gate: Exclude<Gate, { kind: "wait" }> } | null = null;
    for (let index = 0; index < pending.length; index += 1) {
      const result = prerequisiteGate(
        pending[index].skillId,
        requiredEdges,
        acquired,
        placed,
        afterBreak,
        rankIndex,
        nameOf,
      );
      if (result.kind !== "wait") {
        picked = { index, gate: result };
        break;
      }
    }

    if (!picked) {
      for (const item of pending) {
        afterBreak.set(item.skillId, {
          skillId: item.skillId,
          name: item.name,
          effortHours: skillById.get(item.skillId)?.effortHours,
          reason: "Waits on steps that are not part of this plan yet.",
          needsEstimate: false,
        });
      }
      break;
    }

    const { gate } = picked;
    const [item] = pending.splice(picked.index, 1);
    const effort = skillById.get(item.skillId)?.effortHours ?? 0;

    if (gate.kind === "blocked") {
      afterBreak.set(item.skillId, {
        skillId: item.skillId,
        name: item.name,
        effortHours: effort,
        reason: `Builds on ${gate.prerequisiteName}, so it comes right after that.`,
        needsEstimate: false,
      });
      continue;
    }

    const earliest = gate.earliestWeek;
    if (earliest > lastWeek) {
      afterBreak.set(item.skillId, {
        skillId: item.skillId,
        name: item.name,
        effortHours: effort,
        reason: `Builds on ${gate.latestPrerequisite}, which lands in your last Level, so it makes a great first step after the break.`,
        needsEstimate: false,
      });
      continue;
    }

    const single = findSingleWeek(remaining, earliest, effort);
    if (single !== -1) {
      remaining[single] -= effort;
      tasksByWeek[single].push({
        milestoneId: item.skillId,
        name: item.name,
        hours: effort,
        kind: "skill",
      });
      placed.set(item.skillId, { startWeek: single, endWeek: single });
      continue;
    }

    const room = remaining.slice(earliest).reduce((sum, hours) => sum + hours, 0);
    if (room >= effort) {
      const parts: { week: number; hours: number }[] = [];
      let left = effort;
      for (let week = earliest; week <= lastWeek && left > 0; week += 1) {
        const take = Math.min(remaining[week], left);
        if (take > 0) {
          parts.push({ week, hours: take });
          left -= take;
        }
      }
      const largestWeek = Math.max(...weeks.map((week) => week.hoursCapacity));
      const why =
        effort > largestWeek
          ? `a single week has at most ${largestWeek} hours`
          : "no single week has that much room left";
      const first = parts[0].week + 1;
      const last = parts[parts.length - 1].week + 1;
      const note = `Split across Levels ${first}–${last} because it needs ${effort} hours and ${why}.`;
      parts.forEach((part, index) => {
        remaining[part.week] -= part.hours;
        tasksByWeek[part.week].push({
          milestoneId: item.skillId,
          name: item.name,
          hours: part.hours,
          kind: "skill",
          part: { index: index + 1, total: parts.length },
          note,
        });
      });
      placed.set(item.skillId, {
        startWeek: parts[0].week,
        endWeek: parts[parts.length - 1].week,
      });
      continue;
    }

    afterBreak.set(item.skillId, {
      skillId: item.skillId,
      name: item.name,
      effortHours: effort,
      reason:
        room === 0
          ? `Needs ${effort} hours, and your break is already full of earlier steps.`
          : `Needs ${effort - room} more ${effort - room === 1 ? "hour" : "hours"} than your break has left.`,
      needsEstimate: false,
    });
  }

  const finaleReady = option.usesSkillIds.every(
    (skillId) => acquired.has(skillId) || placed.has(skillId),
  );

  const finale: FinalePlacement = {
    projectId: option.id,
    name: option.name,
    description: option.description,
    hours: finaleHours,
    fullHours: option.effortHours,
    shrunk,
    note: shrunk
      ? `A smaller version that fits the ${finaleHours} ${finaleHours === 1 ? "hour" : "hours"} in your last Level.`
      : undefined,
  };

  tasksByWeek[lastWeek].push({
    milestoneId: option.id,
    name: option.name,
    hours: finaleHours,
    kind: "finale",
    note: finale.note,
  });

  const levels: ScheduledLevel[] = weeks.map((week, index) => {
    const tasks = tasksByWeek[index];
    return {
      levelNumber: week.levelNumber,
      weekStart: week.weekStart,
      weekEnd: week.weekEnd,
      hoursCapacity: week.hoursCapacity,
      scheduledMilestoneIds: [...new Set(tasks.map((task) => task.milestoneId))],
      hoursUsed: tasks.reduce((sum, task) => sum + task.hours, 0),
      tasks,
      isFinaleLevel: index === lastWeek,
    };
  });

  const ordered = [...afterBreak.values()].sort(
    (a, b) =>
      (rankIndex.get(a.skillId) ?? 0) - (rankIndex.get(b.skillId) ?? 0),
  );

  return {
    finaleReady,
    schedule: {
      levels,
      finale,
      afterBreak: ordered,
      totalCapacity: weeks.reduce((sum, week) => sum + week.hoursCapacity, 0),
      hoursScheduled: levels.reduce((sum, level) => sum + level.hoursUsed, 0),
    },
  };
}

type Gate =
  | { kind: "wait" }
  | { kind: "blocked"; prerequisiteName: string }
  | { kind: "ready"; earliestWeek: number; latestPrerequisite: string };

function prerequisiteGate(
  skillId: string,
  requiredEdges: Dependency[],
  acquired: Set<string>,
  placed: Map<string, Placement>,
  afterBreak: Map<string, AfterBreakItem>,
  rankIndex: Map<string, number>,
  nameOf: (skillId: string) => string,
): Gate {
  const incoming = requiredEdges.filter((edge) => edge.dependentSkillId === skillId);
  const groups = new Map<string, string[]>();
  const singles: string[] = [];
  for (const edge of incoming) {
    if (edge.alternativeGroup) {
      const list = groups.get(edge.alternativeGroup) ?? [];
      list.push(edge.prerequisiteSkillId);
      groups.set(edge.alternativeGroup, list);
    } else {
      singles.push(edge.prerequisiteSkillId);
    }
  }

  let earliestWeek = 0;
  let latestPrerequisite = "";

  const consider = (prerequisiteId: string) => {
    const placement = placed.get(prerequisiteId);
    if (placement && placement.endWeek + 1 >= earliestWeek) {
      earliestWeek = placement.endWeek + 1;
      latestPrerequisite = nameOf(prerequisiteId);
    }
  };

  for (const prerequisiteId of singles) {
    if (acquired.has(prerequisiteId)) continue;
    if (placed.has(prerequisiteId)) {
      consider(prerequisiteId);
      continue;
    }
    if (rankIndex.has(prerequisiteId) && !afterBreak.has(prerequisiteId)) {
      return { kind: "wait" };
    }
    return { kind: "blocked", prerequisiteName: nameOf(prerequisiteId) };
  }

  for (const members of groups.values()) {
    if (members.some((member) => acquired.has(member))) continue;
    const placedMembers = members.filter((member) => placed.has(member));
    if (placedMembers.length > 0) {
      const soonest = placedMembers.reduce((best, member) =>
        (placed.get(member)?.endWeek ?? 0) < (placed.get(best)?.endWeek ?? 0)
          ? member
          : best,
      );
      consider(soonest);
      continue;
    }
    const stillPending = members.some(
      (member) => rankIndex.has(member) && !afterBreak.has(member),
    );
    if (stillPending) {
      return { kind: "wait" };
    }
    return {
      kind: "blocked",
      prerequisiteName: members.map(nameOf).join(" or "),
    };
  }

  return { kind: "ready", earliestWeek, latestPrerequisite };
}

function findSingleWeek(remaining: number[], earliest: number, effort: number): number {
  for (let week = earliest; week < remaining.length; week += 1) {
    if (remaining[week] >= effort) return week;
  }
  return -1;
}
