import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { demonstratedIds } from "@/lib/progress/milestones";
import {
  finaleProjectsForRole,
  recommendProjects,
  type ProjectRecommendation,
} from "@/lib/projects/catalogue";
import { daysLeft, validateBreakPlan, type BreakPlanInput } from "@/lib/schedule/breakPlan";
import { paceIndicator, type PaceIndicator } from "@/lib/schedule/pace";
import {
  buildRoadmap,
  studyPaceAdvice,
  type DeferredSkill,
  type Roadmap,
  type RoadmapCandidate,
} from "@/lib/schedule/roadmap";
import { buildStage4Plan, type Stage4Plan } from "@/lib/scoring/stage4Plan";
import type {
  BreakPlan,
  ExtractedProfile,
  ProgressEvent,
  SkillSwap,
  StudentProfile,
} from "@/types/models";

export interface Stage5Input {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId: string;
  breakPlan: BreakPlanInput;
  progress?: ProgressEvent[];
  swaps?: SkillSwap[];
  today: string;
}

export interface Stage5Plan {
  stage4: Stage4Plan;
  breakPlan: BreakPlan;
  roadmap: Roadmap;
  pace: PaceIndicator;
  paceAdvice: string;
  daysLeft: number;
  completedSkillIds: string[];
  completedProjectIds: string[];
  acquiredSkillIds: Set<string>;
  recommendations: ProjectRecommendation[];
}

export type Stage5Result =
  | { ok: true; plan: Stage5Plan }
  | { ok: false; errors: string[] };

function applySwaps(
  ranked: RoadmapCandidate[],
  swaps: SkillSwap[],
  acquired: Set<string>,
  nameOf: (skillId: string) => string,
): { ranked: RoadmapCandidate[]; deferred: DeferredSkill[] } {
  const order = [...ranked];
  const deferred: DeferredSkill[] = [];
  for (const swap of swaps) {
    if (acquired.has(swap.skillId)) continue;
    const index = order.findIndex((item) => item.skillId === swap.skillId);
    if (index === -1) continue;
    order.splice(index, 1);
    const replacementId = swap.replacementId;
    if (replacementId && !acquired.has(replacementId)) {
      const existing = order.findIndex((item) => item.skillId === replacementId);
      if (existing === -1) {
        order.splice(index, 0, { skillId: replacementId, name: nameOf(replacementId) });
      } else if (existing > index) {
        const [moved] = order.splice(existing, 1);
        order.splice(index, 0, moved);
      }
    }
    deferred.push({
      skillId: swap.skillId,
      name: nameOf(swap.skillId),
      reason: replacementId
        ? `You swapped this for ${nameOf(replacementId)}. It will feel easier once that is done.`
        : "You chose to save this for later. It will be here when you're ready.",
    });
  }
  return { ranked: order, deferred };
}

export function buildStage5Plan(input: Stage5Input): Stage5Result {
  const validated = validateBreakPlan(input.breakPlan);
  if (!validated.ok) {
    return validated;
  }

  const breakPlan = validated.plan;
  const progress = input.progress ?? [];
  const graph = loadSkillGraph();
  const role =
    graph.roles.find((item) => item.id === input.roleId) ?? graph.roles[0];
  const skillIds = new Set(graph.skills.map((skill) => skill.id));
  const nameOf = (skillId: string) =>
    graph.skills.find((skill) => skill.id === skillId)?.name ?? skillId;

  const demonstrated = demonstratedIds(progress);
  const completedSkillIds = demonstrated.filter((id) => skillIds.has(id));
  const completedProjectIds = demonstrated.filter((id) => !skillIds.has(id));

  const stage4 = buildStage4Plan({
    student: input.student,
    target: input.target,
    hoursPerWeek: breakPlan.hoursPerWeek,
    roleId: role.id,
    progress,
  });

  const acquiredSkillIds = new Set(
    stage4.readiness
      .filter((item) => item.state === "acquired")
      .map((item) => item.skillId),
  );
  for (const skillId of completedSkillIds) acquiredSkillIds.add(skillId);

  const { ranked, deferred } = applySwaps(
    stage4.ranked,
    input.swaps ?? [],
    acquiredSkillIds,
    nameOf,
  );
  const completedProjects = new Set(completedProjectIds);

  const roadmap = buildRoadmap({
    ranked,
    skills: graph.skills,
    dependencies: graph.dependencies,
    acquiredSkillIds: [...acquiredSkillIds],
    finaleOptions: finaleProjectsForRole(role.id).filter(
      (project) =>
        !completedProjects.has(project.id) || project.teachesSkillIds.length === 0,
    ),
    deferred,
  });

  return {
    ok: true,
    plan: {
      stage4,
      breakPlan,
      roadmap,
      pace: paceIndicator(breakPlan, input.today),
      paceAdvice: studyPaceAdvice(breakPlan.hoursPerWeek),
      daysLeft: daysLeft(breakPlan, input.today),
      completedSkillIds,
      completedProjectIds,
      acquiredSkillIds,
      recommendations: recommendProjects({
        dependencies: graph.dependencies,
        acquiredSkillIds,
        relevantSkillIds: new Set(stage4.readiness.map((item) => item.skillId)),
        completedProjectIds: completedProjects,
      }),
    },
  };
}
