import { describe, expect, it } from "vitest";
import { layoutLeftToRight } from "@/lib/graph/layout";
import { computeSkillReadiness } from "@/lib/graph/readiness";
import { rankNextActions } from "@/lib/scoring/scoreActions";
import { buildStage4Plan } from "@/lib/scoring/stage4Plan";
import { SCORE_FACTORS } from "@/lib/scoring/weights";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import type { Dependency, Skill, SkillStatus } from "@/types/models";

describe("readiness and node states", () => {
  it("marks demonstrated skills acquired and blocks skills with missing required prerequisites", () => {
    const plan = buildStage4Plan({ hoursPerWeek: 8 });
    const byId = new Map(plan.readiness.map((item) => [item.skillId, item]));

    expect(byId.get("python-basics")?.state).toBe("acquired");
    expect(byId.get("pandas")?.state).toBe("in_progress");
    expect(byId.get("numpy")?.state).toBe("ready");
    expect(byId.get("data-visualization")?.state).toBe("blocked");
    expect(byId.get("data-visualization")?.missingPrerequisites).toContain("Pandas");
    expect(byId.get("rest-apis")?.state).toBe("optional");
  });

  it("treats an alternative path as met when either required option is demonstrated", () => {
    const skills: Skill[] = [
      skill("python-basics", "Python basics"),
      skill("javascript", "JavaScript"),
      skill("aws-lambda", "AWS Lambda"),
    ];
    const dependencies: Dependency[] = [
      edge("python-basics", "aws-lambda", false, "lambda-language"),
      edge("javascript", "aws-lambda", false, "lambda-language"),
    ];
    const statuses = new Map<string, SkillStatus>([
      ["python-basics", "demonstrated"],
      ["javascript", "not_found"],
      ["aws-lambda", "not_found"],
    ]);

    const readiness = computeSkillReadiness({
      skills,
      dependencies,
      statuses,
      roleSkillIds: new Set(["python-basics", "javascript", "aws-lambda"]),
      relevanceBySkill: new Map([
        ["python-basics", "foundational"],
        ["javascript", "foundational"],
        ["aws-lambda", "specialised"],
      ]),
    });

    expect(readiness.find((item) => item.skillId === "aws-lambda")?.state).toBe(
      "ready",
    );
  });

  it("does not block a skill when only an optional prerequisite is missing", () => {
    const plan = buildStage4Plan({ hoursPerWeek: 8 });
    const git = plan.readiness.find((item) => item.skillId === "git-github");
    expect(git?.status).toBe("claimed");
    expect(git?.state).toBe("ready");
    expect(git?.missingPrerequisites).toEqual([]);
  });
});

describe("scoring and ranking", () => {
  it("never recommends an already demonstrated skill", () => {
    const plan = buildStage4Plan({ hoursPerWeek: 8 });
    expect(plan.ranked.some((item) => item.skillId === "python-basics")).toBe(
      false,
    );
    expect(plan.ranked.every((item) => item.status !== "demonstrated")).toBe(true);
  });

  it("never ranks a blocked skill above a ready skill", () => {
    const plan = buildStage4Plan({ hoursPerWeek: 8 });
    const firstBlocked = plan.ranked.findIndex((item) => item.state === "blocked");
    const lastReady = plan.ranked
      .map((item, index) => (item.state === "ready" ? index : -1))
      .reduce((latest, index) => Math.max(latest, index), -1);

    expect(firstBlocked).toBeGreaterThan(-1);
    expect(lastReady).toBeGreaterThan(-1);
    expect(firstBlocked).toBeGreaterThan(lastReady);
  });

  it("returns the same ranking for the same inputs", () => {
    const first = buildStage4Plan({ hoursPerWeek: 8 }).ranked.map(
      (item) => item.skillId,
    );
    const second = buildStage4Plan({ hoursPerWeek: 8 }).ranked.map(
      (item) => item.skillId,
    );
    expect(second).toEqual(first);
  });

  it("puts every factor value into the explanation", () => {
    const plan = buildStage4Plan({ hoursPerWeek: 6 });
    const next = plan.nextActions[0];
    expect(next).toBeTruthy();

    for (const factor of SCORE_FACTORS) {
      const label = factor === "evidenceValue" ? "evidence value" : factor;
      expect(next?.explanation).toContain(
        `${label} ${next.factors[factor].toFixed(2)}`,
      );
    }
    expect(next?.explanation).toContain(next.score.toFixed(4));
    expect(plan.nextActions.length).toBeGreaterThanOrEqual(3);
    expect(plan.nextActions.length).toBeLessThanOrEqual(5);

    const numpy = plan.ranked.find((item) => item.skillId === "numpy");
    expect(numpy?.explanation).toContain("Python basics");
    expect(numpy?.explanation).toContain("College attendance dashboard");
  });

  it("changes feasibility when available hours change", () => {
    const graph = loadSkillGraph();
    const readiness = buildStage4Plan({ hoursPerWeek: 8 }).readiness;
    const wide = rankNextActions({
      readiness,
      skills: graph.skills,
      dependencies: graph.dependencies,
      hoursPerWeek: 8,
      evidenceBySkill: new Map(),
      roleName: "AI/ML Engineer",
    });
    const narrow = rankNextActions({
      readiness,
      skills: graph.skills,
      dependencies: graph.dependencies,
      hoursPerWeek: 2,
      evidenceBySkill: new Map(),
      roleName: "AI/ML Engineer",
    });
    const wideNumpy = wide.find((item) => item.skillId === "numpy");
    const narrowNumpy = narrow.find((item) => item.skillId === "numpy");
    expect(narrowNumpy?.factors.feasibility).toBeLessThan(
      wideNumpy?.factors.feasibility ?? 0,
    );
  });
});

describe("left-to-right layout", () => {
  it("places a prerequisite to the left of the skill that depends on it", () => {
    const placed = layoutLeftToRight(
      [
        { id: "python-basics", width: 180, height: 64 },
        { id: "numpy", width: 180, height: 64 },
      ],
      [{ source: "python-basics", target: "numpy" }],
    );
    const python = placed.find((node) => node.id === "python-basics");
    const numpy = placed.find((node) => node.id === "numpy");
    expect(python && numpy && python.x < numpy.x).toBe(true);
  });
});

function skill(id: string, name: string): Skill {
  return {
    id,
    name,
    category: "cloud",
    level: "intermediate",
    description: name,
    aliases: [],
  };
}

function edge(
  prerequisiteSkillId: string,
  dependentSkillId: string,
  optional: boolean,
  alternativeGroup?: string,
): Dependency {
  return {
    prerequisiteSkillId,
    dependentSkillId,
    relationshipType: optional ? "optional" : "required",
    rationale: `${prerequisiteSkillId} before ${dependentSkillId}`,
    confidence: 0.8,
    optional,
    alternativeGroup,
  };
}
