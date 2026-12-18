import skillsJson from "@/data/skills.json";
import dependenciesJson from "@/data/dependencies.json";
import rolesJson from "@/data/roles.json";
import { detectCycle } from "@/lib/graph/cycleCheck";
import { topologicalSort } from "@/lib/graph/topoSort";
import { buildAliasIndex } from "@/lib/taxonomy/aliases";
import type { Dependency, RoleModel, Skill, SkillGraph } from "@/types/models";

export interface LoadedSkillGraph extends SkillGraph {
  aliasIndex: Map<string, string>;
  topologicalOrder: string[];
  cycle: string[];
}

export class GraphLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GraphLoadError";
  }
}

export function loadSkillGraph(
  skills: Skill[] = skillsJson as Skill[],
  dependencies: Dependency[] = dependenciesJson as Dependency[],
  roles: RoleModel[] = rolesJson as RoleModel[],
): LoadedSkillGraph {
  const skillIds = new Set(skills.map((skill) => skill.id));

  if (skillIds.size !== skills.length) {
    throw new GraphLoadError("Skill IDs must be unique.");
  }

  for (const edge of dependencies) {
    if (!skillIds.has(edge.prerequisiteSkillId)) {
      throw new GraphLoadError(
        `Unknown prerequisite skill: ${edge.prerequisiteSkillId}`,
      );
    }
    if (!skillIds.has(edge.dependentSkillId)) {
      throw new GraphLoadError(
        `Unknown dependent skill: ${edge.dependentSkillId}`,
      );
    }
    if (edge.prerequisiteSkillId === edge.dependentSkillId) {
      throw new GraphLoadError(
        `Skill ${edge.prerequisiteSkillId} cannot depend on itself.`,
      );
    }
  }

  for (const role of roles) {
    for (const ref of role.skills) {
      if (!skillIds.has(ref.skillId)) {
        throw new GraphLoadError(
          `Role ${role.id} references unknown skill ${ref.skillId}`,
        );
      }
    }
  }

  const ids = [...skillIds];
  const cycleCheck = detectCycle(ids, dependencies);
  if (cycleCheck.hasCycle) {
    throw new GraphLoadError(
      `Skill graph has a cycle: ${cycleCheck.cycle.join(" -> ")}`,
    );
  }

  const sorted = topologicalSort(ids, dependencies);
  if (sorted.blocked.length > 0) {
    throw new GraphLoadError(
      `Skill graph could not be ordered. Blocked: ${sorted.blocked.join(", ")}`,
    );
  }

  return {
    skills,
    dependencies,
    roles,
    aliasIndex: buildAliasIndex(skills),
    topologicalOrder: sorted.order,
    cycle: [],
  };
}
