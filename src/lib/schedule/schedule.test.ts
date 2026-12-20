import { describe, expect, it } from "vitest";
import {
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { unmetRequiredPrerequisites } from "@/lib/graph/readiness";
import { allProjects, finaleProjectsForRole } from "@/lib/projects/catalogue";
import {
  addDays,
  validateBreakPlan,
  type BreakPlanInput,
} from "@/lib/schedule/breakPlan";
import { paceIndicator } from "@/lib/schedule/pace";
import { buildRoadmap, studyPaceAdvice, type Roadmap } from "@/lib/schedule/roadmap";
import { buildStage5Plan } from "@/lib/schedule/stage5Plan";
import type { Dependency, Project, Skill } from "@/types/models";

const START = "2026-12-21";
const UNKIND = /fail|behind|missed|streak|lazy|should have|too slow/i;

function plan(
  breakPlan: Partial<BreakPlanInput> = {},
  completedSkillIds: string[] = [],
  roleId = "ai-ml-engineer",
) {
  const result = buildStage5Plan({
    student: sampleStudentProfile(),
    target: sampleTargetProfile(),
    roleId,
    breakPlan: { startDate: START, numberOfWeeks: 4, hoursPerWeek: 8, ...breakPlan },
    progress: completedSkillIds.map((milestoneId) => ({
      milestoneId,
      status: "demonstrated" as const,
      timestamp: `${START}T00:00:00.000Z`,
    })),
    today: START,
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  return result.plan;
}

function expectValidRoadmap(
  roadmap: Roadmap,
  dependencies: Dependency[],
  acquired: Set<string>,
) {
  expect(roadmap.finale.id.length).toBeGreaterThan(0);

  const stepOf = new Map(roadmap.items.map((item) => [item.skillId, item.stepNumber]));
  const inScope = new Set([...acquired, ...stepOf.keys()]);
  for (const item of roadmap.items) {
    const unmet = unmetRequiredPrerequisites(item.skillId, dependencies, (id) => {
      if (!inScope.has(id) || acquired.has(id)) return true;
      const before = stepOf.get(id);
      return before !== undefined && before < item.stepNumber;
    });
    expect(unmet, `${item.skillId} comes before its prerequisites`).toEqual([]);
  }
}

function skill(id: string, name: string): Skill {
  return {
    id,
    name,
    category: "data",
    level: "beginner",
    effortHours: 4,
    description: name,
    aliases: [],
  };
}

function edge(prerequisite: string, dependent: string): Dependency {
  return {
    prerequisiteSkillId: prerequisite,
    dependentSkillId: dependent,
    relationshipType: "required",
    rationale: "test",
    confidence: 1,
    optional: false,
  };
}

const LOG: Project = {
  id: "log",
  name: "Publish a learning log",
  area: "foundations",
  difficulty: 1,
  whatToBuild: "Write up what you learned.",
  teachesSkillIds: [],
  completionCriteria: ["Published"],
  effortHours: 2,
  finaleForRoles: ["test"],
};

describe("break plan validation", () => {
  it("computes weeks, end date and overall hours", () => {
    const fromWeeks = validateBreakPlan({ startDate: START, numberOfWeeks: 4, hoursPerWeek: 8 });
    expect(fromWeeks.ok && fromWeeks.plan.endDate).toBe("2027-01-17");

    const fromEnd = validateBreakPlan({ startDate: START, endDate: "2026-12-30", hoursPerWeek: 7 });
    expect(fromEnd.ok && fromEnd.plan.numberOfWeeks).toBe(2);
  });

  it("rejects invalid input with plain-language errors", () => {
    const cases: BreakPlanInput[] = [
      { startDate: "2026-13-01", numberOfWeeks: 4, hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 9, hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 0, hoursPerWeek: 8 },
      { startDate: START, endDate: "2026-12-01", hoursPerWeek: 8 },
      { startDate: START, endDate: "2027-03-30", hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 4, hoursPerWeek: 0 },
      { startDate: START, endDate: "not-a-date", hoursPerWeek: 8 },
    ];
    for (const input of cases) {
      const result = validateBreakPlan(input);
      expect(result.ok, JSON.stringify(input)).toBe(false);
      if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
    }
  });
});

describe("skill graph and finale data", () => {
  it("gives every role a finale that needs no specific skills", () => {
    const graph = loadSkillGraph();
    const skillIds = new Set(graph.skills.map((item) => item.id));
    for (const role of graph.roles) {
      const options = finaleProjectsForRole(role.id);
      expect(options.length).toBeGreaterThan(0);
      expect(options[options.length - 1].teachesSkillIds).toEqual([]);
    }
    for (const project of allProjects()) {
      expect(project.effortHours).toBeGreaterThan(0);
      for (const skillId of project.teachesSkillIds) {
        expect(skillIds.has(skillId), skillId).toBe(true);
      }
    }
  });
});

describe("roadmap", () => {
  it("includes every remaining topic in prerequisite order and always picks a finale", () => {
    const graph = loadSkillGraph();
    for (const roleId of graph.roles.map((role) => role.id)) {
      const result = plan({}, [], roleId);
      const acquired = new Set(
        result.stage4.readiness
          .filter((item) => item.state === "acquired")
          .map((item) => item.skillId),
      );
      expect(result.roadmap.items.length).toBe(result.stage4.ranked.length);
      expectValidRoadmap(result.roadmap, graph.dependencies, acquired);
    }
  });

  it("is deterministic for the same input", () => {
    const first = plan({ numberOfWeeks: 5, hoursPerWeek: 9 });
    const second = plan({ numberOfWeeks: 5, hoursPerWeek: 9 });
    expect(second.roadmap).toEqual(first.roadmap);
  });

  it("places prerequisites before dependents", () => {
    const roadmap = buildRoadmap({
      ranked: [
        { skillId: "b", name: "B" },
        { skillId: "a", name: "A" },
      ],
      skills: [skill("a", "A"), skill("b", "B")],
      dependencies: [edge("a", "b")],
      acquiredSkillIds: [],
      finaleOptions: [LOG],
    });
    expect(roadmap.items.map((item) => item.skillId)).toEqual(["a", "b"]);
    expect(roadmap.items[0].readyNow).toBe(true);
    expect(roadmap.items[1].readyNow).toBe(false);
    expect(roadmap.items[1].buildsOn).toEqual(["A"]);
  });

  it("removes completed topics from the roadmap", () => {
    const before = plan();
    const first = before.roadmap.items[0];
    expect(first).toBeDefined();
    const after = plan({}, [first.skillId]);
    expect(after.roadmap.items.some((item) => item.skillId === first.skillId)).toBe(false);
  });
});

describe("changing the study pace", () => {
  it("updates the pace advice and days left", () => {
    const before = plan({ hoursPerWeek: 8 });
    const after = plan({ hoursPerWeek: 14, numberOfWeeks: undefined, endDate: "2027-01-03" });
    expect(before.paceAdvice).toContain("8 hours a week");
    expect(after.paceAdvice).toContain("14 hours a week");
    expect(after.paceAdvice).toContain("2 hours a day");
    expect(before.daysLeft).toBe(28);
    expect(after.daysLeft).toBe(14);
  });
});

describe("pace indicator and study advice", () => {
  it("shows days left, gentle status, and overall study pace advice", () => {
    const result = validateBreakPlan({
      startDate: START,
      numberOfWeeks: 4,
      hoursPerWeek: 7,
    });
    if (!result.ok) throw new Error("expected a valid plan");
    const breakPlan = result.plan;

    expect(paceIndicator(breakPlan, "2026-12-01").daysLeft).toBe(28);
    expect(paceIndicator(breakPlan, START).daysLeft).toBe(28);
    expect(paceIndicator(breakPlan, addDays(START, 10)).daysLeft).toBe(18);
    expect(paceIndicator(breakPlan, "2027-02-01").daysLeft).toBe(0);
    for (const today of ["2026-12-01", START, addDays(START, 10), "2027-02-01"]) {
      expect(paceIndicator(breakPlan, today).message).not.toMatch(UNKIND);
    }
    expect(studyPaceAdvice(7)).toContain("7 hours a week");
    expect(studyPaceAdvice(7)).toContain("1 hour a day");
    expect(studyPaceAdvice(3)).toContain("minutes a day");
  });
});
