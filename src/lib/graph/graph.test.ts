import { describe, expect, it } from "vitest";
import { detectCycle } from "@/lib/graph/cycleCheck";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { topologicalSort } from "@/lib/graph/topoSort";
import { resolveSkillId } from "@/lib/taxonomy/aliases";
import type { Dependency, Skill } from "@/types/models";

const tinySkills: Skill[] = [
  {
    id: "a",
    name: "A",
    category: "tools",
    level: "beginner",
    description: "A",
    aliases: [],
  },
  {
    id: "b",
    name: "B",
    category: "tools",
    level: "beginner",
    description: "B",
    aliases: [],
  },
];

describe("curated skill graph", () => {
  it("loads the graph, roles, and aliases", () => {
    const graph = loadSkillGraph();

    expect(graph.skills.length).toBeGreaterThan(20);
    expect(graph.dependencies.length).toBeGreaterThan(20);
    expect(graph.roles.map((role) => role.id)).toEqual([
      "ai-ml-engineer",
      "frontend-developer",
      "cloud-engineer",
    ]);
    expect(resolveSkillId("JS", graph.aliasIndex)).toBe("javascript");
    expect(resolveSkillId("sklearn", graph.aliasIndex)).toBe("scikit-learn");
  });

  it("passes cycle check and keeps a valid AI/ML order", () => {
    const graph = loadSkillGraph();
    const order = graph.topologicalOrder;

    expect(graph.cycle).toEqual([]);
    expect(order.indexOf("python-basics")).toBeLessThan(order.indexOf("numpy"));
    expect(order.indexOf("numpy")).toBeLessThan(order.indexOf("pandas"));
    expect(order.indexOf("pandas")).toBeLessThan(order.indexOf("data-analysis"));
    expect(order.indexOf("data-analysis")).toBeLessThan(
      order.indexOf("machine-learning-basics"),
    );
    expect(order.indexOf("machine-learning-basics")).toBeLessThan(
      order.indexOf("deep-learning"),
    );
  });

  it("lets Git and command line sit beside Python", () => {
    const graph = loadSkillGraph();
    const pythonIndex = graph.topologicalOrder.indexOf("python-basics");
    const gitIndex = graph.topologicalOrder.indexOf("git-github");

    expect(pythonIndex).toBeGreaterThanOrEqual(0);
    expect(gitIndex).toBeGreaterThanOrEqual(0);
  });
});

describe("cycle check", () => {
  it("detects a cycle instead of hiding it", () => {
    const cyclic: Dependency[] = [
      {
        prerequisiteSkillId: "a",
        dependentSkillId: "b",
        relationshipType: "required",
        rationale: "a before b",
        confidence: 1,
        optional: false,
      },
      {
        prerequisiteSkillId: "b",
        dependentSkillId: "a",
        relationshipType: "required",
        rationale: "b before a",
        confidence: 1,
        optional: false,
      },
    ];

    const result = detectCycle(["a", "b"], cyclic);
    expect(result.hasCycle).toBe(true);
    expect(result.cycle[0]).toBe(result.cycle[result.cycle.length - 1]);

    expect(() => loadSkillGraph(tinySkills, cyclic, [])).toThrow(/cycle/i);
  });

  it("reports blocked nodes if a required cycle remains", () => {
    const cyclic: Dependency[] = [
      {
        prerequisiteSkillId: "a",
        dependentSkillId: "b",
        relationshipType: "required",
        rationale: "a before b",
        confidence: 1,
        optional: false,
      },
      {
        prerequisiteSkillId: "b",
        dependentSkillId: "a",
        relationshipType: "required",
        rationale: "b before a",
        confidence: 1,
        optional: false,
      },
    ];

    const result = topologicalSort(["a", "b"], cyclic);
    expect(result.blocked.sort()).toEqual(["a", "b"]);
  });
});
