import { unmetRequiredPrerequisites } from "@/lib/graph/readiness";
import type { Dependency, Skill } from "@/types/models";

export interface EasierOption {
  skillId: string;
  name: string;
  kind: "smaller_step" | "other_path";
  reason: string;
}

/**
 * Easier ways in when a skill feels too difficult: a smaller prerequisite the student
 * can start now, or another member of an alternative group from the graph.
 */
export function easierOptions(input: {
  skillId: string;
  skills: Skill[];
  dependencies: Dependency[];
  acquired: Set<string>;
}): EasierOption[] {
  const skillById = new Map(input.skills.map((skill) => [skill.id, skill]));
  const nameOf = (skillId: string) => skillById.get(skillId)?.name ?? skillId;
  const target = nameOf(input.skillId);
  const isReady = (skillId: string) =>
    unmetRequiredPrerequisites(skillId, input.dependencies, (id) => input.acquired.has(id))
      .length === 0;

  const options = new Map<string, EasierOption>();
  const visited = new Set<string>([input.skillId]);
  const queue: { skillId: string; via: string | null }[] = [
    { skillId: input.skillId, via: null },
  ];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const unmet = unmetRequiredPrerequisites(current.skillId, input.dependencies, (id) =>
      input.acquired.has(id),
    ).flat();
    const helpful = input.dependencies
      .filter(
        (edge) =>
          edge.dependentSkillId === current.skillId &&
          edge.optional &&
          !edge.alternativeGroup,
      )
      .map((edge) => edge.prerequisiteSkillId);
    const prerequisites = [...new Set([...unmet, ...helpful])].sort();
    for (const prerequisiteId of prerequisites) {
      if (visited.has(prerequisiteId) || input.acquired.has(prerequisiteId)) continue;
      visited.add(prerequisiteId);
      const via = current.via;
      if (isReady(prerequisiteId)) {
        options.set(prerequisiteId, {
          skillId: prerequisiteId,
          name: nameOf(prerequisiteId),
          kind: "smaller_step",
          reason: via
            ? `${nameOf(prerequisiteId)} comes before ${nameOf(via)}, which ${target} builds on. You can start it now.`
            : `${nameOf(prerequisiteId)} is a smaller step that ${target} builds on. You can start it now.`,
        });
      } else {
        queue.push({ skillId: prerequisiteId, via: via ?? prerequisiteId });
      }
    }
  }

  for (const edge of input.dependencies) {
    if (edge.prerequisiteSkillId !== input.skillId || !edge.alternativeGroup) continue;
    const others = input.dependencies.filter(
      (other) =>
        other.alternativeGroup === edge.alternativeGroup &&
        other.dependentSkillId === edge.dependentSkillId &&
        other.prerequisiteSkillId !== input.skillId,
    );
    for (const other of others) {
      const otherId = other.prerequisiteSkillId;
      if (options.has(otherId) || input.acquired.has(otherId) || !isReady(otherId)) continue;
      options.set(otherId, {
        skillId: otherId,
        name: nameOf(otherId),
        kind: "other_path",
        reason: `${nameOf(otherId)} also works as a way into ${nameOf(edge.dependentSkillId)}, so you can take that path instead.`,
      });
    }
  }

  return [...options.values()].sort(
    (a, b) =>
      Number(a.kind === "other_path") - Number(b.kind === "other_path") ||
      (skillById.get(a.skillId)?.effortHours ?? 0) -
        (skillById.get(b.skillId)?.effortHours ?? 0) ||
      a.skillId.localeCompare(b.skillId),
  );
}
