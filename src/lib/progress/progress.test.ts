import { describe, expect, it } from "vitest";
import {
  compareProfiles,
  roleTargetProfile,
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { unmetRequiredPrerequisites } from "@/lib/graph/readiness";
import { easierOptions } from "@/lib/progress/easier";
import { explainProject, explainSkill, skillPlacement } from "@/lib/progress/explain";
import { completeProject, displayStatus, recordProgress } from "@/lib/progress/milestones";
import { unlockMessage, unlockReport } from "@/lib/progress/unlocks";
import {
  allProjects,
  finaleProjectsForRole,
  projectBlockers,
  projectById,
  whyThisProject,
} from "@/lib/projects/catalogue";
import { buildStage5Plan, type Stage5Input } from "@/lib/schedule/stage5Plan";
import type { Roadmap } from "@/lib/schedule/roadmap";
import type { ExtractedProfile, ProgressEvent, SkillSwap } from "@/types/models";

const START = "2026-12-21";
const AT = `${START}T10:00:00.000Z`;
const UNKIND = /fail|behind|missed|streak|lazy|should have|too slow/i;
const graph = loadSkillGraph();
const nameOf = (skillId: string) =>
  graph.skills.find((skill) => skill.id === skillId)?.name ?? skillId;

function plan(
  overrides: Partial<Stage5Input> & {
    progress?: ProgressEvent[];
    swaps?: SkillSwap[];
    target?: ExtractedProfile;
  } = {},
) {
  const result = buildStage5Plan({
    student: sampleStudentProfile(),
    target: sampleTargetProfile(),
    roleId: "ai-ml-engineer",
    breakPlan: { startDate: START, numberOfWeeks: 4, hoursPerWeek: 8 },
    today: START,
    ...overrides,
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  return result.plan;
}

function expectPrerequisitesFirst(roadmap: Roadmap, acquired: Set<string>) {
  const stepOf = new Map(roadmap.items.map((item) => [item.skillId, item.stepNumber]));
  for (const item of roadmap.items) {
    const unmet = unmetRequiredPrerequisites(item.skillId, graph.dependencies, (id) => {
      if (acquired.has(id)) return true;
      const before = stepOf.get(id);
      return before !== undefined && before < item.stepNumber;
    });
    expect(unmet, `${item.skillId} comes before its prerequisites`).toEqual([]);
  }
}

function project(projectId: string) {
  const found = projectById(projectId);
  if (!found) throw new Error(`Missing project ${projectId}`);
  return found;
}

describe("project catalogue", () => {
  it("covers every area with real skills, criteria and gradually rising difficulty", () => {
    const skillIds = new Set(graph.skills.map((skill) => skill.id));
    const byArea = new Map<string, number[]>();
    for (const item of allProjects()) {
      expect(item.whatToBuild.length, item.id).toBeGreaterThan(0);
      expect(item.completionCriteria.length, item.id).toBeGreaterThan(0);
      expect(item.effortHours, item.id).toBeGreaterThan(0);
      for (const skillId of item.teachesSkillIds) {
        expect(skillIds.has(skillId), `${item.id} → ${skillId}`).toBe(true);
      }
      byArea.set(item.area, [...(byArea.get(item.area) ?? []), item.difficulty]);
    }
    expect([...byArea.keys()].sort()).toEqual(["cloud", "data", "foundations", "ml", "web"]);
    for (const [area, levels] of byArea) {
      const sorted = [...levels].sort();
      expect(sorted.length, area).toBeGreaterThanOrEqual(3);
      for (let index = 1; index < sorted.length; index += 1) {
        expect(sorted[index] - sorted[index - 1], area).toBeLessThanOrEqual(1);
      }
    }
  });

  it("feeds every role's finale from the catalogue, ending with an option that always fits", () => {
    for (const role of graph.roles) {
      const options = finaleProjectsForRole(role.id);
      expect(options.length, role.id).toBeGreaterThanOrEqual(2);
      expect(options.at(-1)?.teachesSkillIds).toEqual([]);
      const chosen = plan({ roleId: role.id, target: roleTargetProfile(role.id) }).roadmap
        .finale.id;
      expect(options.map((item) => item.id)).toContain(chosen);
    }
  });

  it("recommends only projects the student is ready for, with a why line naming real skills", () => {
    const result = plan();
    expect(result.recommendations.length).toBeGreaterThan(0);
    const difficulties = result.recommendations.map((item) => item.project.difficulty);
    expect(difficulties).toEqual([...difficulties].sort());
    for (const recommendation of result.recommendations) {
      expect(
        projectBlockers(recommendation.project, graph.dependencies, result.acquiredSkillIds),
      ).toEqual([]);
      const why = whyThisProject(recommendation, nameOf);
      expect(recommendation.newSkillIds.some((skillId) => why.includes(nameOf(skillId)))).toBe(
        true,
      );
    }
    expect(result.recommendations.map((item) => item.project.id)).toContain(
      "numpy-stats-notebook",
    );
    expect(result.recommendations.map((item) => item.project.id)).not.toContain(
      "ml-prediction-demo",
    );
  });
});

describe("milestone states", () => {
  it("lets a student mark a skill Demonstrated with one tap and no evidence", () => {
    const events = recordProgress([], {
      milestoneId: "numpy",
      status: "demonstrated",
      timestamp: AT,
    });
    expect(displayStatus(events, "numpy")).toBe("demonstrated");
    const after = plan({ progress: events });
    expect(after.stage4.readiness.find((skill) => skill.skillId === "numpy")?.state).toBe(
      "acquired",
    );
  });

  it("keeps a timestamped history of every state change", () => {
    let events: ProgressEvent[] = [];
    const steps = [
      { status: "learning" as const, timestamp: "2026-12-21T09:00:00.000Z" },
      { status: "learning" as const, timestamp: "2026-12-21T09:30:00.000Z" },
      { status: "practised" as const, timestamp: "2026-12-22T09:00:00.000Z" },
      { status: "demonstrated" as const, timestamp: "2026-12-23T09:00:00.000Z" },
    ];
    for (const step of steps) {
      events = recordProgress(events, { milestoneId: "numpy", ...step });
    }
    expect(events.map((event) => [event.status, event.timestamp])).toEqual([
      ["learning", "2026-12-21T09:00:00.000Z"],
      ["practised", "2026-12-22T09:00:00.000Z"],
      ["demonstrated", "2026-12-23T09:00:00.000Z"],
    ]);
  });

  it("moves a skill to in progress while Learning or Practised", () => {
    const events = recordProgress([], { milestoneId: "numpy", status: "learning", timestamp: AT });
    const after = plan({ progress: events });
    expect(after.stage4.readiness.find((skill) => skill.skillId === "numpy")?.state).toBe(
      "in_progress",
    );
  });

  it("lets a student undo Demonstrated, which puts the skill back on the plan", () => {
    const known = recordProgress([], { milestoneId: "numpy", status: "demonstrated", timestamp: AT });
    const undone = recordProgress(known, {
      milestoneId: "numpy",
      status: "not_started",
      timestamp: AT,
    });
    expect(displayStatus(undone, "numpy")).toBe("not_started");
    const after = plan({ progress: undone });
    expect(after.stage4.readiness.find((skill) => skill.skillId === "numpy")?.status).toBe(
      "not_found",
    );
    expect(after.roadmap.items.some((item) => item.skillId === "numpy")).toBe(true);
  });
});

describe("completing a project", () => {
  const notebook = project("numpy-stats-notebook");
  const events = completeProject([], notebook, AT);
  const before = plan();
  const after = plan({ progress: events });

  it("marks the project and every skill it teaches as demonstrated with one tap", () => {
    expect(displayStatus(events, notebook.id)).toBe("demonstrated");
    for (const skillId of notebook.teachesSkillIds) {
      expect(displayStatus(events, skillId)).toBe("demonstrated");
      const event = events.find((item) => item.milestoneId === skillId);
      expect(event?.viaProjectId).toBe(notebook.id);
    }
  });

  it("changes statuses and unlocks exactly the newly ready skills", () => {
    for (const skillId of notebook.teachesSkillIds) {
      expect(after.stage4.readiness.find((skill) => skill.skillId === skillId)?.state).toBe(
        "acquired",
      );
    }
    const report = unlockReport(before.stage4.readiness, after.stage4.readiness);
    expect(report.demonstrated).toEqual(["Jupyter notebooks", "NumPy", "Statistics basics"]);
    expect(report.unlocked).toEqual(["Pandas"]);
    expect(unlockMessage(report)).toEqual([
      "You demonstrated Jupyter notebooks, NumPy and Statistics basics.",
      "That unlocked Pandas, so you can start it now.",
    ]);
    expect(after.completedProjectIds).toEqual(["numpy-stats-notebook"]);
    expect(after.recommendations.map((item) => item.project.id)).not.toContain(
      "numpy-stats-notebook",
    );
    expect(after.recommendations.map((item) => item.project.id)).toContain("pandas-cleaning");
  });

  it("updates the roadmap so finished skills leave the plan", () => {
    const inRoadmap = (roadmap: Roadmap) => new Set(roadmap.items.map((item) => item.skillId));
    expect(inRoadmap(before.roadmap).has("numpy")).toBe(true);
    for (const skillId of notebook.teachesSkillIds) {
      expect(inRoadmap(after.roadmap).has(skillId)).toBe(false);
    }
    expect(after.roadmap).not.toEqual(before.roadmap);
    expectPrerequisitesFirst(after.roadmap, after.acquiredSkillIds);
    for (const line of unlockMessage(unlockReport(before.stage4.readiness, after.stage4.readiness))) {
      expect(line).not.toMatch(UNKIND);
    }
  });
});

describe("this is too difficult", () => {
  it("offers only smaller steps or other paths the student can start now", () => {
    const base = plan();
    for (const skill of base.stage4.readiness) {
      for (const option of easierOptions({
        skillId: skill.skillId,
        skills: graph.skills,
        dependencies: graph.dependencies,
        acquired: base.acquiredSkillIds,
      })) {
        expect(option.skillId).not.toBe(skill.skillId);
        expect(base.acquiredSkillIds.has(option.skillId)).toBe(false);
        expect(
          unmetRequiredPrerequisites(option.skillId, graph.dependencies, (id) =>
            base.acquiredSkillIds.has(id),
          ),
          `${option.skillId} offered for ${skill.skillId}`,
        ).toEqual([]);
        expect(option.reason).not.toMatch(UNKIND);
      }
    }
    expect(
      easierOptions({
        skillId: "aws-lambda",
        skills: graph.skills,
        dependencies: graph.dependencies,
        acquired: base.acquiredSkillIds,
      }).map((option) => option.skillId),
    ).toEqual(["aws-cloud-concepts"]);
  });

  it("offers another member of an alternative group as a different path", () => {
    const options = easierOptions({
      skillId: "javascript",
      skills: graph.skills,
      dependencies: graph.dependencies,
      acquired: new Set(["html"]),
    });
    expect(options.find((option) => option.kind === "other_path")?.skillId).toBe(
      "python-basics",
    );
  });

  it("swaps in the easier step and re-orders with prerequisites still respected", () => {
    const before = plan();
    const options = easierOptions({
      skillId: "data-analysis",
      skills: graph.skills,
      dependencies: graph.dependencies,
      acquired: before.acquiredSkillIds,
    });
    expect(options.length).toBeGreaterThan(0);
    const swap = { skillId: "data-analysis", replacementId: options[0].skillId };
    const after = plan({ swaps: [swap] });

    const deferred = after.roadmap.items.find((item) => item.skillId === "data-analysis");
    const replacement = after.roadmap.items.find((item) => item.skillId === options[0].skillId);
    expect(deferred?.deferredReason).toBe(
      `You swapped this for ${options[0].name}. It will feel easier once that is done.`,
    );
    expect(replacement!.stepNumber).toBeLessThan(deferred!.stepNumber);
    expectPrerequisitesFirst(after.roadmap, after.acquiredSkillIds);
  });
});

describe("why am I seeing this?", () => {
  it("names the evidence and prerequisites for skills and projects", () => {
    const result = plan();
    const pandas = result.stage4.readiness.find((skill) => skill.skillId === "pandas");
    if (!pandas) throw new Error("pandas missing");
    const skillText = explainSkill({
      skill: pandas,
      roleName: result.stage4.roleName,
      profileEvidence: result.stage4.evidenceBySkill.get("pandas"),
      placement: skillPlacement(result.roadmap, "pandas"),
      unlocks: ["Data analysis"],
    });
    expect(skillText.lines.join(" ")).toContain("Learn first: NumPy (not yet)");
    expect(skillText.lines.join(" ")).toContain("From what you shared");

    const projectText = explainProject({
      project: project("data-story-notebook"),
      nameOf,
      acquired: result.acquiredSkillIds,
      dependencies: graph.dependencies,
      roleName: result.stage4.roleName,
      roleSkillIds: result.stage4.roleSkillIds,
    });
    const joined = projectText.lines.join(" ");
    expect(joined).toContain("It teaches Pandas and Data visualisation.");
    expect(joined).toContain("Learn first: NumPy.");
    expect(joined).not.toContain("Evidence to save");
  });
});

describe("pick a career role instead", () => {
  it("uses the role model as the target through comparison, graph, scoring and roadmap", () => {
    const target = roleTargetProfile("frontend-developer");
    expect(target.sourceType).toBe("role_model");
    const roleSkills = graph.roles.find((role) => role.id === "frontend-developer")!.skills;
    expect(target.skills.map((skill) => skill.skillId).sort()).toEqual(
      roleSkills.map((skill) => skill.skillId).sort(),
    );

    const comparison = compareProfiles(sampleStudentProfile(), target, "frontend-developer");
    expect(comparison.roleName).toBe("Frontend Developer");
    expect(comparison.skills.map((skill) => skill.skillId).sort()).toEqual(
      roleSkills.map((skill) => skill.skillId).sort(),
    );
    expect(comparison.skills.some((skill) => skill.skillId === "pytorch")).toBe(false);

    const result = plan({ roleId: "frontend-developer", target });
    const visible = new Set(result.stage4.readiness.map((skill) => skill.skillId));
    expect(visible.has("react")).toBe(true);
    expect(visible.has("pytorch")).toBe(false);
    expect(result.stage4.ranked.length).toBeGreaterThan(0);
    expect(result.stage4.ranked.every((action) => visible.has(action.skillId))).toBe(true);
    expect(finaleProjectsForRole("frontend-developer").map((item) => item.id)).toContain(
      result.roadmap.finale.id,
    );
    const ordered = result.roadmap.items.map((item) => item.skillId);
    expect(ordered.length).toBeGreaterThan(0);
    expect(ordered.every((skillId) => visible.has(skillId))).toBe(true);
    expectPrerequisitesFirst(result.roadmap, result.acquiredSkillIds);
  });
});
