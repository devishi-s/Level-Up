import projectsJson from "@/data/projects.json";
import type { FinaleProject } from "@/types/models";

const PROJECTS = projectsJson as FinaleProject[];

export function allFinaleProjects(): FinaleProject[] {
  return PROJECTS;
}

// Ordered from most ambitious to simplest. The last option for each role needs no
// specific skills, so a finale can always be placed.
export function finaleProjectsForRole(roleId: string): FinaleProject[] {
  return PROJECTS.filter((project) => project.roleId === roleId);
}
