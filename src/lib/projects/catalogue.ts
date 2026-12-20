import projectsJson from "@/data/projects.json";
import { unmetRequiredPrerequisites } from "@/lib/graph/readiness";
import { joinNames } from "@/lib/text";
import type { Dependency, Project, ProjectDifficulty } from "@/types/models";

const PROJECTS = projectsJson as Project[];

export const DIFFICULTY_LABEL: Record<ProjectDifficulty, string> = {
  1: "Gentle start",
  2: "Building up",
  3: "Stretch",
  4: "Big climb",
};

export function allProjects(): Project[] {
  return PROJECTS;
}

export function projectById(projectId: string): Project | undefined {
  return PROJECTS.find((project) => project.id === projectId);
}

// Ordered from most ambitious to simplest. The last option teaches no specific skill,
// so a finale can always be placed.
export function finaleProjectsForRole(roleId: string): Project[] {
  return PROJECTS.filter((project) => project.finaleForRoles.includes(roleId)).sort(
    (a, b) =>
      Number(a.teachesSkillIds.length === 0) - Number(b.teachesSkillIds.length === 0) ||
      b.difficulty - a.difficulty ||
      b.effortHours - a.effortHours ||
      a.id.localeCompare(b.id),
  );
}

/** Required prerequisites that stop a student from starting this project yet. */
export function projectBlockers(
  project: Project,
  dependencies: Dependency[],
  acquired: Set<string>,
): string[][] {
  const taught = new Set(project.teachesSkillIds);
  const isMet = (skillId: string) => acquired.has(skillId) || taught.has(skillId);
  const seen = new Set<string>();
  const blockers: string[][] = [];
  for (const skillId of project.teachesSkillIds) {
    if (acquired.has(skillId)) continue;
    for (const members of unmetRequiredPrerequisites(skillId, dependencies, isMet)) {
      const key = members.join("|");
      if (!seen.has(key)) {
        seen.add(key);
        blockers.push(members);
      }
    }
  }
  return blockers;
}

export interface ProjectRecommendation {
  project: Project;
  newSkillIds: string[];
  buildsOnSkillIds: string[];
}

export function recommendProjects(input: {
  dependencies: Dependency[];
  acquiredSkillIds: Set<string>;
  relevantSkillIds: Set<string>;
  completedProjectIds: Set<string>;
}): ProjectRecommendation[] {
  const recommendations: ProjectRecommendation[] = [];
  for (const project of PROJECTS) {
    if (input.completedProjectIds.has(project.id)) continue;
    const newSkillIds = project.teachesSkillIds.filter(
      (skillId) =>
        input.relevantSkillIds.has(skillId) && !input.acquiredSkillIds.has(skillId),
    );
    if (newSkillIds.length === 0) continue;
    if (projectBlockers(project, input.dependencies, input.acquiredSkillIds).length > 0) {
      continue;
    }
    const taught = new Set(project.teachesSkillIds);
    const buildsOnSkillIds = [
      ...new Set(
        input.dependencies
          .filter(
            (edge) =>
              !edge.optional &&
              taught.has(edge.dependentSkillId) &&
              !taught.has(edge.prerequisiteSkillId) &&
              input.acquiredSkillIds.has(edge.prerequisiteSkillId),
          )
          .map((edge) => edge.prerequisiteSkillId),
      ),
    ].sort();
    recommendations.push({ project, newSkillIds, buildsOnSkillIds });
  }
  return recommendations.sort(
    (a, b) =>
      a.project.difficulty - b.project.difficulty ||
      b.newSkillIds.length - a.newSkillIds.length ||
      a.project.id.localeCompare(b.project.id),
  );
}

export function whyThisProject(
  recommendation: ProjectRecommendation,
  nameOf: (skillId: string) => string,
): string {
  const practises = `It practises ${joinNames(recommendation.newSkillIds.map(nameOf))}`;
  if (recommendation.buildsOnSkillIds.length === 0) {
    return `${practises}, and you can start it without learning anything else first.`;
  }
  return `${practises}, building on ${joinNames(
    recommendation.buildsOnSkillIds.map(nameOf),
  )}, which you already have.`;
}
