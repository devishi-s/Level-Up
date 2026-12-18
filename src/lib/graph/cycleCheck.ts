import type { Dependency } from "@/types/models";

export interface CycleCheckResult {
  hasCycle: boolean;
  cycle: string[];
}

export function detectCycle(
  skillIds: string[],
  dependencies: Dependency[],
): CycleCheckResult {
  const adjacency = new Map<string, string[]>();
  for (const id of skillIds) {
    adjacency.set(id, []);
  }

  for (const edge of dependencies) {
    const next = adjacency.get(edge.prerequisiteSkillId);
    if (next) {
      next.push(edge.dependentSkillId);
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  function walk(node: string): string[] | null {
    visiting.add(node);
    stack.push(node);

    for (const next of adjacency.get(node) ?? []) {
      if (visiting.has(next)) {
        const start = stack.indexOf(next);
        return [...stack.slice(start), next];
      }
      if (!visited.has(next)) {
        const cycle = walk(next);
        if (cycle) {
          return cycle;
        }
      }
    }

    stack.pop();
    visiting.delete(node);
    visited.add(node);
    return null;
  }

  for (const id of skillIds) {
    if (!visited.has(id)) {
      const cycle = walk(id);
      if (cycle) {
        return { hasCycle: true, cycle };
      }
    }
  }

  return { hasCycle: false, cycle: [] };
}
