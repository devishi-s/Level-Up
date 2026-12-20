import { unmetRequiredPrerequisites } from "@/lib/graph/readiness";
import type { Dependency, Project, Skill } from "@/types/models";

export interface RoadmapCandidate {
  skillId: string;
  name: string;
}

export interface DeferredSkill extends RoadmapCandidate {
  reason: string;
}

export interface RoadmapItem {
  skillId: string;
  name: string;
  stepNumber: number;
  readyNow: boolean;
  buildsOn: string[];
  deferredReason?: string;
}

export interface Roadmap {
  items: RoadmapItem[];
  finale: Project;
}

export interface RoadmapInput {
  ranked: RoadmapCandidate[];
  skills: Skill[];
  dependencies: Dependency[];
  acquiredSkillIds: string[];
  finaleOptions: Project[];
  deferred?: DeferredSkill[];
}

export function studyPaceAdvice(hoursPerWeek: number): string {
  const perDay = hoursPerWeek / 7;
  const daily =
    perDay < 1
      ? `about ${Math.max(10, Math.round((perDay * 60) / 5) * 5)} minutes a day`
      : `about ${Number(perDay.toFixed(1))} ${Number(perDay.toFixed(1)) === 1 ? "hour" : "hours"} a day`;
  return `Aim for ${hoursPerWeek} ${hoursPerWeek === 1 ? "hour" : "hours"} a week (${daily}) at your own pace.`;
}

export function buildRoadmap(input: RoadmapInput): Roadmap {
  if (input.finaleOptions.length === 0) {
    throw new Error("A roadmap needs at least one finale project option.");
  }

  const skillById = new Map(input.skills.map((skill) => [skill.id, skill]));
  const nameOf = (skillId: string) => skillById.get(skillId)?.name ?? skillId;
  const acquired = new Set(input.acquiredSkillIds);
  const deferredList = (input.deferred ?? []).filter((item) => !acquired.has(item.skillId));
  const deferredById = new Map(deferredList.map((item) => [item.skillId, item.reason]));

  const seen = new Set<string>(deferredList.map((item) => item.skillId));
  const pending: RoadmapCandidate[] = [];
  for (const item of input.ranked) {
    if (acquired.has(item.skillId) || seen.has(item.skillId)) continue;
    seen.add(item.skillId);
    pending.push(item);
  }

  const placed = new Set<string>();
  const ordered: RoadmapItem[] = [];

  const pushItem = (item: RoadmapCandidate, deferredReason?: string) => {
    const unmetNow = unmetRequiredPrerequisites(item.skillId, input.dependencies, (id) =>
      acquired.has(id),
    );
    const buildsOn = unmetNow.map((members) => members.map(nameOf).join(" or "));
    placed.add(item.skillId);
    ordered.push({
      skillId: item.skillId,
      name: item.name,
      stepNumber: ordered.length + 1,
      readyNow: unmetNow.length === 0 && !deferredReason,
      buildsOn,
      ...(deferredReason ? { deferredReason } : {}),
    });
  };

  while (pending.length > 0) {
    const nextIndex = pending.findIndex(
      (item) =>
        unmetRequiredPrerequisites(
          item.skillId,
          input.dependencies,
          (id) => acquired.has(id) || placed.has(id),
        ).length === 0,
    );
    if (nextIndex === -1) break;
    const [picked] = pending.splice(nextIndex, 1);
    pushItem(picked);
  }

  for (const item of deferredList) {
    pushItem(item, deferredById.get(item.skillId));
  }

  // Any remaining skills whose prerequisites were deferred follow in valid order.
  while (pending.length > 0) {
    const nextIndex = pending.findIndex(
      (item) =>
        unmetRequiredPrerequisites(
          item.skillId,
          input.dependencies,
          (id) => acquired.has(id) || placed.has(id),
        ).length === 0,
    );
    const [picked] = pending.splice(nextIndex === -1 ? 0 : nextIndex, 1);
    pushItem(picked);
  }

  const covered = new Set([...acquired, ...placed]);
  const finale =
    input.finaleOptions.find((option) =>
      option.teachesSkillIds.every((skillId) => covered.has(skillId)),
    ) ?? input.finaleOptions[input.finaleOptions.length - 1];

  return { items: ordered, finale };
}
