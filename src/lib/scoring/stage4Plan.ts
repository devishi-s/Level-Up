import {
  compareProfiles,
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { correctedStudentProfile } from "@/lib/compare/corrections";
import { statusForStudentSkill } from "@/lib/compare/skillStatus";
import { computeSkillReadiness, type SkillReadiness } from "@/lib/graph/readiness";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { rankNextActions, type RankedAction } from "@/lib/scoring/scoreActions";
import { progressOverride } from "@/lib/progress/milestones";
import type {
  Dependency,
  ExtractedProfile,
  ProgressEvent,
  SkillStatus,
  StudentProfile,
} from "@/types/models";

export interface Stage4Plan {
  roleName: string;
  hoursPerWeek: number;
  readiness: SkillReadiness[];
  dependencies: Dependency[];
  ranked: RankedAction[];
  nextActions: RankedAction[];
  roleSkillIds: Set<string>;
  evidenceBySkill: Map<string, string>;
}

export function buildStage4Plan(input?: {
  student?: StudentProfile;
  target?: ExtractedProfile;
  hoursPerWeek?: number;
  roleId?: string;
  progress?: ProgressEvent[];
}): Stage4Plan {
  const student = input?.student ?? sampleStudentProfile();
  const target = input?.target ?? sampleTargetProfile();
  const hoursPerWeek = input?.hoursPerWeek ?? student.availableWeeklyHours;
  const roleId = input?.roleId ?? "ai-ml-engineer";
  const graph = loadSkillGraph();
  const role = graph.roles.find((item) => item.id === roleId) ?? graph.roles[0];
  const progress = input?.progress ?? [];
  const comparison = compareProfiles(student, target, role.id, progress);
  const corrected = correctedStudentProfile(student);
  const extracted = new Map(
    corrected.skills.map((skill) => [skill.skillId, skill]),
  );
  const statuses = new Map<string, SkillStatus>();

  for (const skill of graph.skills) {
    const compared = comparison.skills.find((item) => item.skillId === skill.id);
    statuses.set(
      skill.id,
      progressOverride(progress, skill.id) ??
        compared?.status ??
        statusForStudentSkill(extracted.get(skill.id)),
    );
  }

  const readiness = computeSkillReadiness({
    skills: graph.skills,
    dependencies: graph.dependencies,
    statuses,
    roleSkillIds: new Set(role.skills.map((skill) => skill.skillId)),
    relevanceBySkill: new Map(
      role.skills.map((skill) => [skill.skillId, skill.relevance]),
    ),
  });

  const evidenceBySkill = new Map<string, string>();
  for (const skill of corrected.skills) {
    const excerpt =
      skill.evidence.find((item) => item.sourceReference === "student-correction")
        ?.excerpt ??
      skill.evidence.find(
        (item) => item.applicationSignal === skill.applicationSignal,
      )?.excerpt ??
      skill.evidence[0]?.excerpt;
    if (excerpt) {
      evidenceBySkill.set(skill.skillId, excerpt);
    }
  }

  const ranked = rankNextActions({
    readiness,
    skills: graph.skills,
    dependencies: graph.dependencies,
    hoursPerWeek,
    evidenceBySkill,
    roleName: role.name,
  });

  const visible = new Set(readiness.map((item) => item.skillId));

  return {
    roleName: role.name,
    hoursPerWeek,
    readiness,
    dependencies: graph.dependencies.filter(
      (edge) =>
        visible.has(edge.prerequisiteSkillId) && visible.has(edge.dependentSkillId),
    ),
    ranked,
    nextActions: ranked.slice(0, 5),
    roleSkillIds: new Set(role.skills.map((skill) => skill.skillId)),
    evidenceBySkill,
  };
}
