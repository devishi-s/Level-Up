import type { Dependency } from "@/types/models";

export interface TopoSortResult {
  order: string[];
  blocked: string[];
}

function requiredEdges(dependencies: Dependency[]): Dependency[] {
  return dependencies.filter((edge) => !edge.optional);
}

export function topologicalSort(
  skillIds: string[],
  dependencies: Dependency[],
): TopoSortResult {
  const remaining = new Set(skillIds);
  const order: string[] = [];
  const edges = requiredEdges(dependencies);

  while (remaining.size > 0) {
    const ready = [...remaining].filter((skillId) =>
      prerequisitesSatisfied(skillId, remaining, edges),
    );

    if (ready.length === 0) {
      return { order, blocked: [...remaining] };
    }

    ready.sort();
    for (const skillId of ready) {
      remaining.delete(skillId);
      order.push(skillId);
    }
  }

  return { order, blocked: [] };
}

function prerequisitesSatisfied(
  skillId: string,
  remaining: Set<string>,
  edges: Dependency[],
): boolean {
  const incoming = edges.filter((edge) => edge.dependentSkillId === skillId);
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

  for (const edge of singles) {
    if (remaining.has(edge.prerequisiteSkillId)) {
      return false;
    }
  }

  for (const group of groups.values()) {
    const anyReady = group.some(
      (edge) => !remaining.has(edge.prerequisiteSkillId),
    );
    if (!anyReady) {
      return false;
    }
  }

  return true;
}
