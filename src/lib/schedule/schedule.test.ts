import { describe, expect, it } from "vitest";
import {
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import {
  addDays,
  validateBreakPlan,
  weekSlots,
  type BreakPlanInput,
} from "@/lib/schedule/breakPlan";
import { paceIndicator } from "@/lib/schedule/pace";
import { allFinaleProjects, finaleProjectsForRole } from "@/lib/schedule/projects";
import { summarizeChanges } from "@/lib/schedule/recalculate";
import { buildSchedule, type Schedule } from "@/lib/schedule/scheduler";
import { buildStage5Plan, snapshotOf } from "@/lib/schedule/stage5Plan";
import type { Dependency, FinaleProject, Skill } from "@/types/models";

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
    completedSkillIds,
    today: START,
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  return result.plan;
}

function spans(schedule: Schedule): Map<string, { start: number; end: number }> {
  const map = new Map<string, { start: number; end: number }>();
  for (const level of schedule.levels) {
    for (const task of level.tasks) {
      if (task.kind !== "skill") continue;
      const span = map.get(task.milestoneId);
      map.set(task.milestoneId, {
        start: span?.start ?? level.levelNumber,
        end: level.levelNumber,
      });
    }
  }
  return map;
}

function expectValidSchedule(
  schedule: Schedule,
  dependencies: Dependency[],
  acquired: Set<string>,
) {
  for (const level of schedule.levels) {
    expect(level.hoursUsed).toBeLessThanOrEqual(level.hoursCapacity);
    expect(level.tasks.reduce((sum, task) => sum + task.hours, 0)).toBe(level.hoursUsed);
  }

  const finaleTasks = schedule.levels.flatMap((level) =>
    level.tasks.filter((task) => task.kind === "finale").map(() => level),
  );
  expect(finaleTasks).toHaveLength(1);
  expect(finaleTasks[0].isFinaleLevel).toBe(true);
  expect(finaleTasks[0].levelNumber).toBe(schedule.levels.length);
  expect(schedule.finale.hours).toBeGreaterThan(0);

  const scheduled = spans(schedule);
  const required = dependencies.filter((edge) => !edge.optional);
  for (const [skillId, span] of scheduled) {
    const incoming = required.filter((edge) => edge.dependentSkillId === skillId);
    const groups = new Map<string, string[]>();
    for (const edge of incoming) {
      const key = edge.alternativeGroup ?? `single:${edge.prerequisiteSkillId}`;
      groups.set(key, [...(groups.get(key) ?? []), edge.prerequisiteSkillId]);
    }
    for (const members of groups.values()) {
      const met = members.some((member) => {
        if (acquired.has(member)) return true;
        const before = scheduled.get(member);
        return before !== undefined && before.end < span.start;
      });
      expect(met, `${skillId} is scheduled before ${members.join(" or ")}`).toBe(true);
    }
  }

  for (const item of schedule.afterBreak) {
    expect(item.reason).not.toMatch(UNKIND);
  }
}

function skill(id: string, name: string, effortHours?: number): Skill {
  return {
    id,
    name,
    category: "data",
    level: "beginner",
    effortHours,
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

const LOG: FinaleProject = {
  id: "log",
  roleId: "test",
  name: "Publish a learning log",
  description: "Write up what you learned.",
  effortHours: 2,
  minimumEffortHours: 1,
  usesSkillIds: [],
};

function slots(capacities: number[]) {
  return capacities.map((hoursCapacity, index) => ({
    levelNumber: index + 1,
    weekStart: addDays(START, index * 7),
    weekEnd: addDays(START, index * 7 + 6),
    hoursCapacity,
  }));
}

describe("break plan validation", () => {
  it("computes weeks, end date, capacity and partial last weeks", () => {
    const fromWeeks = validateBreakPlan({ startDate: START, numberOfWeeks: 4, hoursPerWeek: 8 });
    expect(fromWeeks.ok && fromWeeks.plan.endDate).toBe("2027-01-17");
    expect(fromWeeks.ok && fromWeeks.plan.hoursByWeek).toEqual([8, 8, 8, 8]);

    const fromEnd = validateBreakPlan({ startDate: START, endDate: "2026-12-30", hoursPerWeek: 7 });
    expect(fromEnd.ok && fromEnd.plan.numberOfWeeks).toBe(2);
    expect(fromEnd.ok && fromEnd.plan.hoursByWeek).toEqual([7, 3]);

    const lighter = validateBreakPlan({
      startDate: START,
      numberOfWeeks: 3,
      hoursPerWeek: 10,
      hoursByWeek: [null, 4],
    });
    expect(lighter.ok && lighter.plan.hoursByWeek).toEqual([10, 4, 10]);
  });

  it("rejects invalid input with plain-language errors", () => {
    const cases: BreakPlanInput[] = [
      { startDate: "2026-13-01", numberOfWeeks: 4, hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 9, hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 0, hoursPerWeek: 8 },
      { startDate: START, endDate: "2026-12-01", hoursPerWeek: 8 },
      { startDate: START, endDate: "2027-03-30", hoursPerWeek: 8 },
      { startDate: START, numberOfWeeks: 4, hoursPerWeek: 0 },
      { startDate: START, numberOfWeeks: 2, hoursPerWeek: 8, hoursByWeek: [12] },
      { startDate: START, numberOfWeeks: 2, hoursPerWeek: 8, hoursByWeek: [8, 0] },
      { startDate: START, numberOfWeeks: 1, hoursPerWeek: 8, hoursByWeek: [8, 8] },
    ];
    for (const input of cases) {
      const result = validateBreakPlan(input);
      expect(result.ok, JSON.stringify(input)).toBe(false);
      if (!result.ok) expect(result.errors.length).toBeGreaterThan(0);
    }
  });
});

describe("skill graph effort and finale data", () => {
  it("gives every skill an effort estimate and every role a finale that needs no specific skills", () => {
    const graph = loadSkillGraph();
    const skillIds = new Set(graph.skills.map((item) => item.id));
    for (const item of graph.skills) {
      expect(item.effortHours, item.id).toBeGreaterThan(0);
    }
    for (const role of graph.roles) {
      const options = finaleProjectsForRole(role.id);
      expect(options.length).toBeGreaterThan(0);
      expect(options[options.length - 1].usesSkillIds).toEqual([]);
    }
    for (const project of allFinaleProjects()) {
      expect(project.minimumEffortHours).toBeLessThanOrEqual(project.effortHours);
      for (const skillId of project.usesSkillIds) {
        expect(skillIds.has(skillId), skillId).toBe(true);
      }
    }
  });
});

describe("scheduler", () => {
  it("never exceeds capacity, keeps prerequisite order, and always places the finale", () => {
    const graph = loadSkillGraph();
    for (const roleId of graph.roles.map((role) => role.id)) {
      for (const numberOfWeeks of [1, 2, 3, 4, 5, 6, 7, 8]) {
        for (const hoursPerWeek of [1, 2, 4, 8, 12, 20]) {
          const result = plan({ numberOfWeeks, hoursPerWeek }, [], roleId);
          const acquired = new Set(
            result.stage4.readiness
              .filter((item) => item.state === "acquired")
              .map((item) => item.skillId),
          );
          expect(result.schedule.levels).toHaveLength(numberOfWeeks);
          expectValidSchedule(result.schedule, graph.dependencies, acquired);
        }
      }
    }
  });

  it("is deterministic for the same input", () => {
    const first = plan({ numberOfWeeks: 5, hoursPerWeek: 9, hoursByWeek: [null, 3] });
    const second = plan({ numberOfWeeks: 5, hoursPerWeek: 9, hoursByWeek: [null, 3] });
    expect(second.schedule).toEqual(first.schedule);
    expect(JSON.stringify(second.schedule)).toBe(JSON.stringify(first.schedule));
  });

  it("schedules dependents in a later Level and lets independent items share a week", () => {
    const schedule = buildSchedule({
      ranked: [
        { skillId: "a", name: "A" },
        { skillId: "b", name: "B" },
        { skillId: "c", name: "C" },
      ],
      skills: [skill("a", "A", 3), skill("b", "B", 3), skill("c", "C", 3)],
      dependencies: [edge("a", "b")],
      acquiredSkillIds: [],
      weeks: slots([8, 8]),
      finaleOptions: [LOG],
    });
    const levelOf = spans(schedule);
    expect(levelOf.get("a")?.start).toBe(1);
    expect(levelOf.get("c")?.start).toBe(1);
    expect(levelOf.get("b")?.start).toBe(2);
  });

  it("handles a 1-week break", () => {
    const result = plan({ numberOfWeeks: 1, hoursPerWeek: 8 });
    expect(result.schedule.levels).toHaveLength(1);
    const [level] = result.schedule.levels;
    expect(level.isFinaleLevel).toBe(true);
    expect(level.hoursUsed).toBeLessThanOrEqual(8);
    expect(level.tasks.some((task) => task.kind === "finale")).toBe(true);
    expect(result.schedule.afterBreak.length).toBeGreaterThan(0);
  });

  it("shrinks the finale but never drops it at very low hours", () => {
    const result = plan({ numberOfWeeks: 2, hoursPerWeek: 1 });
    expect(result.schedule.finale.hours).toBe(1);
    expect(result.schedule.finale.shrunk).toBe(true);
    expect(result.schedule.finale.note).toMatch(/smaller version/);
    expect(result.schedule.levels[1].tasks.some((task) => task.kind === "finale")).toBe(true);
    expect(result.schedule.afterBreak.length).toBeGreaterThan(0);
    for (const item of result.schedule.afterBreak) {
      expect(item.reason.length).toBeGreaterThan(0);
      expect(item.reason).not.toMatch(UNKIND);
    }
  });

  it("splits an oversized milestone across Levels and says so", () => {
    const schedule = buildSchedule({
      ranked: [{ skillId: "big", name: "Big skill" }],
      skills: [skill("big", "Big skill", 20)],
      dependencies: [],
      acquiredSkillIds: [],
      weeks: slots([8, 8, 8, 8]),
      finaleOptions: [LOG],
    });
    const parts = schedule.levels.flatMap((level) =>
      level.tasks.filter((task) => task.milestoneId === "big"),
    );
    expect(parts.map((part) => part.hours)).toEqual([8, 8, 4]);
    expect(parts[0].note).toBe(
      "Split across Levels 1–3 because it needs 20 hours and a single week has at most 8 hours.",
    );
    expect(parts.map((part) => part.part)).toEqual([
      { index: 1, total: 3 },
      { index: 2, total: 3 },
      { index: 3, total: 3 },
    ]);
  });

  it("defers an oversized milestone that cannot fit, with a kind reason", () => {
    const schedule = buildSchedule({
      ranked: [{ skillId: "big", name: "Big skill" }],
      skills: [skill("big", "Big skill", 20)],
      dependencies: [],
      acquiredSkillIds: [],
      weeks: slots([8]),
      finaleOptions: [LOG],
    });
    expect(schedule.levels[0].tasks.map((task) => task.kind)).toEqual(["finale"]);
    expect(schedule.afterBreak).toEqual([
      {
        skillId: "big",
        name: "Big skill",
        effortHours: 20,
        reason: "Needs 14 more hours than your break has left.",
        needsEstimate: false,
      },
    ]);
  });

  it("flags a milestone with no effort estimate instead of guessing", () => {
    const schedule = buildSchedule({
      ranked: [
        { skillId: "mystery", name: "Mystery skill" },
        { skillId: "next", name: "Next skill" },
      ],
      skills: [skill("mystery", "Mystery skill"), skill("next", "Next skill", 2)],
      dependencies: [edge("mystery", "next")],
      acquiredSkillIds: [],
      weeks: slots([8, 8]),
      finaleOptions: [LOG],
    });
    expect(spans(schedule).size).toBe(0);
    const [mystery, next] = schedule.afterBreak;
    expect(mystery.needsEstimate).toBe(true);
    expect(mystery.reason).toMatch(/effort estimate/);
    expect(next.reason).toBe("Builds on Mystery skill, so it comes right after that.");
  });

  it("prefers the most ambitious finale whose skills are covered", () => {
    const ambitious: FinaleProject = {
      ...LOG,
      id: "demo",
      name: "Publish a demo",
      effortHours: 4,
      usesSkillIds: ["a"],
    };
    const covered = buildSchedule({
      ranked: [{ skillId: "a", name: "A" }],
      skills: [skill("a", "A", 3)],
      dependencies: [],
      acquiredSkillIds: [],
      weeks: slots([8, 8]),
      finaleOptions: [ambitious, LOG],
    });
    expect(covered.finale.projectId).toBe("demo");

    const uncovered = buildSchedule({
      ranked: [{ skillId: "a", name: "A" }],
      skills: [skill("a", "A", 30)],
      dependencies: [],
      acquiredSkillIds: [],
      weeks: slots([8, 8]),
      finaleOptions: [ambitious, LOG],
    });
    expect(uncovered.finale.projectId).toBe("log");
  });
});

describe("recalculation", () => {
  it("re-runs on changed hours and explains what moved and why", () => {
    const before = plan({ hoursPerWeek: 4 });
    const after = plan({ hoursPerWeek: 10 });
    expect(after.schedule.hoursScheduled).toBeGreaterThan(before.schedule.hoursScheduled);

    const summary = summarizeChanges(snapshotOf(before), snapshotOf(after));
    expect(summary.length).toBeGreaterThan(0);
    expect(summary.some((line) => line.endsWith("because you now have 10 hours a week."))).toBe(true);
    for (const line of summary) {
      expect(line).not.toMatch(UNKIND);
    }
  });

  it("re-runs on a changed break length", () => {
    const before = plan({ numberOfWeeks: 4 });
    const after = plan({ numberOfWeeks: 2 });
    const summary = summarizeChanges(snapshotOf(before), snapshotOf(after));
    expect(summary.some((line) => line.includes("because your break is now 2 weeks."))).toBe(true);
  });

  it("re-runs on progress and removes finished milestones", () => {
    const before = plan();
    const first = before.schedule.levels[0].tasks.find((task) => task.kind === "skill");
    expect(first).toBeDefined();
    const after = plan({}, [first!.milestoneId]);
    const stillThere = after.schedule.levels.some((level) =>
      level.tasks.some((task) => task.milestoneId === first!.milestoneId),
    );
    expect(stillThere).toBe(false);
    const summary = summarizeChanges(snapshotOf(before), snapshotOf(after));
    expect(summary).toContain(`${first!.name} is done, so it left the plan.`);
  });

  it("says nothing moved when the inputs are the same", () => {
    const same = plan();
    expect(summarizeChanges(snapshotOf(same), snapshotOf(plan()))).toEqual([
      "Nothing moved. Your plan already fits.",
    ]);
  });
});

describe("pace indicator", () => {
  it("shows days left and a gentle status", () => {
    const result = validateBreakPlan({
      startDate: START,
      numberOfWeeks: 4,
      hoursPerWeek: 8,
      hoursByWeek: [null, null, 4],
    });
    if (!result.ok) throw new Error("expected a valid plan");
    const breakPlan = result.plan;

    expect(paceIndicator(breakPlan, "2026-12-01").daysLeft).toBe(28);
    expect(paceIndicator(breakPlan, START).status).toBe("on_track");
    expect(paceIndicator(breakPlan, addDays(START, 10))).toEqual({
      daysLeft: 18,
      currentLevel: 2,
      status: "lighter_week_ahead",
      message: "A lighter week is coming up: Level 3 has 4 hours.",
    });
    expect(paceIndicator(breakPlan, "2027-02-01").daysLeft).toBe(0);
    for (const today of ["2026-12-01", START, addDays(START, 10), "2027-02-01"]) {
      expect(paceIndicator(breakPlan, today).message).not.toMatch(UNKIND);
    }
    expect(weekSlots(breakPlan).map((slot) => slot.hoursCapacity)).toEqual([8, 8, 4, 8]);
  });
});
