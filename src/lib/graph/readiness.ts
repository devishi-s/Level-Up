import type {
  Dependency,
  Skill,
  SkillStatus,
  TargetRelevance,
} from "@/types/models";

export type GraphNodeState =
  | "acquired"
  | "ready"
  | "blocked"
  | "in_progress"
  | "optional";

export interface PrerequisiteView {
  skillId: string;
  name: string;
  optional: boolean;
  alternativeGroup?: string;
  rationale: string;
  met: boolean;
}

export interface SkillReadiness {
  skillId: string;
  name: string;
  status: SkillStatus;
  state: GraphNodeState;
  relevance: TargetRelevance | "supporting";
  requiredForTarget: boolean;
  missingPrerequisites: string[];
  prerequisites: PrerequisiteView[];
}

export function computeSkillReadiness(input: {
  skills: Skill[];
  dependencies: Dependency[];
  statuses: Map<string, SkillStatus>;
  roleSkillIds: Set<string>;
  relevanceBySkill: Map<string, TargetRelevance>;
}): SkillReadiness[] {
  const names = new Map(input.skills.map((skill) => [skill.id, skill.name]));
  const visible = visibleSkillIds(input.roleSkillIds, input.dependencies);
  const acquired = new Set(
    [...input.statuses.entries()]
      .filter(([, status]) => status === "demonstrated")
      .map(([skillId]) => skillId),
  );

  return [...visible]
    .map((skillId) => {
      const status = input.statuses.get(skillId) ?? "not_found";
      const prerequisites = input.dependencies
        .filter(
          (edge) =>
            edge.dependentSkillId === skillId && visible.has(edge.prerequisiteSkillId),
        )
        .map((edge) => ({
          skillId: edge.prerequisiteSkillId,
          name: names.get(edge.prerequisiteSkillId) ?? edge.prerequisiteSkillId,
          optional: edge.optional,
          alternativeGroup: edge.alternativeGroup,
          rationale: edge.rationale,
          met: acquired.has(edge.prerequisiteSkillId),
        }));
      const missing = missingRequiredPrerequisites(
        skillId,
        input.dependencies,
        acquired,
        names,
      );
      const requiredForTarget = input.roleSkillIds.has(skillId);
      const state = stateFor({
        status,
        requiredForTarget,
        missingCount: missing.length,
      });

      return {
        skillId,
        name: names.get(skillId) ?? skillId,
        status,
        state,
        relevance: input.relevanceBySkill.get(skillId) ?? "supporting",
        requiredForTarget,
        missingPrerequisites: missing,
        prerequisites,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function visibleSkillIds(
  roleSkillIds: Set<string>,
  dependencies: Dependency[],
): Set<string> {
  const visible = new Set(roleSkillIds);
  for (const edge of dependencies) {
    if (roleSkillIds.has(edge.dependentSkillId)) {
      visible.add(edge.prerequisiteSkillId);
    }
  }
  return visible;
}

function stateFor(input: {
  status: SkillStatus;
  requiredForTarget: boolean;
  missingCount: number;
}): GraphNodeState {
  if (input.status === "demonstrated") {
    return "acquired";
  }
  if (input.status === "in_progress") {
    return "in_progress";
  }
  if (!input.requiredForTarget) {
    return "optional";
  }
  if (input.missingCount > 0) {
    return "blocked";
  }
  return "ready";
}

function missingRequiredPrerequisites(
  skillId: string,
  dependencies: Dependency[],
  acquired: Set<string>,
  names: Map<string, string>,
): string[] {
  const incoming = dependencies.filter(
    (edge) => edge.dependentSkillId === skillId && !edge.optional,
  );
  const groups = new Map<string, Dependency[]>();
  const singles: Dependency[] = [];

  for (const edge of incoming) {
    if (edge.alternativeGroup) {
      const list = groups.get(edge.alternativeGroup) ?? [];
      list.push(edge);
      groups.set(edge.alternativeGroup, list);
    } else {
      singles.push(edge);
    }
  }

  const missing = singles
    .filter((edge) => !acquired.has(edge.prerequisiteSkillId))
    .map((edge) => names.get(edge.prerequisiteSkillId) ?? edge.prerequisiteSkillId);

  for (const group of groups.values()) {
    const met = group.some((edge) => acquired.has(edge.prerequisiteSkillId));
    if (!met) {
      missing.push(
        group
          .map((edge) => names.get(edge.prerequisiteSkillId) ?? edge.prerequisiteSkillId)
          .join(" or "),
      );
    }
  }

  return missing;
}
