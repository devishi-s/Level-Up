import { addCorrection } from "@/lib/compare/corrections";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import {
  daysLeft,
  totalCapacity,
  validateBreakPlan,
  weekSlots,
  type BreakPlanInput,
  type ValidBreakPlan,
} from "@/lib/schedule/breakPlan";
import { paceIndicator, type PaceIndicator } from "@/lib/schedule/pace";
import { finaleProjectsForRole } from "@/lib/schedule/projects";
import type { PlanSnapshot } from "@/lib/schedule/recalculate";
import { buildSchedule, type Schedule } from "@/lib/schedule/scheduler";
import { buildStage4Plan, type Stage4Plan } from "@/lib/scoring/stage4Plan";
import type { ExtractedProfile, StudentProfile } from "@/types/models";

export interface Stage5Input {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId: string;
  breakPlan: BreakPlanInput;
  completedSkillIds?: string[];
  today: string;
}

export interface Stage5Plan {
  stage4: Stage4Plan;
  breakPlan: ValidBreakPlan;
  schedule: Schedule;
  pace: PaceIndicator;
  totalCapacity: number;
  daysLeft: number;
  completedSkillIds: string[];
}

export type Stage5Result =
  | { ok: true; plan: Stage5Plan }
  | { ok: false; errors: string[] };

export function withProgress(
  student: StudentProfile,
  completedSkillIds: string[],
  today: string,
): StudentProfile {
  return completedSkillIds.reduce(
    (current, skillId) =>
      addCorrection(current, {
        skillId,
        kind: "confirm_known",
        note: "Finished during the winter break.",
        createdAt: `${today}T00:00:00.000Z`,
      }),
    student,
  );
}

export function buildStage5Plan(input: Stage5Input): Stage5Result {
  const validated = validateBreakPlan(input.breakPlan);
  if (!validated.ok) {
    return validated;
  }

  const breakPlan = validated.plan;
  const completedSkillIds = [...new Set(input.completedSkillIds ?? [])].sort();
  const graph = loadSkillGraph();
  const role =
    graph.roles.find((item) => item.id === input.roleId) ?? graph.roles[0];

  const stage4 = buildStage4Plan({
    student: withProgress(input.student, completedSkillIds, input.today),
    target: input.target,
    hoursPerWeek: breakPlan.hoursPerWeek,
    roleId: role.id,
  });

  const schedule = buildSchedule({
    ranked: stage4.ranked,
    skills: graph.skills,
    dependencies: graph.dependencies,
    acquiredSkillIds: stage4.readiness
      .filter((item) => item.state === "acquired")
      .map((item) => item.skillId),
    weeks: weekSlots(breakPlan),
    finaleOptions: finaleProjectsForRole(role.id),
  });

  return {
    ok: true,
    plan: {
      stage4,
      breakPlan,
      schedule,
      pace: paceIndicator(breakPlan, input.today),
      totalCapacity: totalCapacity(breakPlan),
      daysLeft: daysLeft(breakPlan, input.today),
      completedSkillIds,
    },
  };
}

export function snapshotOf(plan: Stage5Plan): PlanSnapshot {
  return {
    breakPlan: plan.breakPlan,
    completedSkillIds: plan.completedSkillIds,
    schedule: plan.schedule,
  };
}
