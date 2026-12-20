import type { SkillReadiness } from "@/lib/graph/readiness";
import { projectBlockers } from "@/lib/projects/catalogue";
import type { Roadmap } from "@/lib/schedule/roadmap";
import { joinNames } from "@/lib/text";
import type { Dependency, Project, TargetRelevance } from "@/types/models";

export interface Explanation {
  title: string;
  lines: string[];
}

const RELEVANCE_TEXT: Record<TargetRelevance, string> = {
  foundational: "a foundational",
  commonly_useful: "a commonly useful",
  specialised: "a specialised",
};

export function skillPlacement(roadmap: Roadmap, skillId: string): string | null {
  const item = roadmap.items.find((entry) => entry.skillId === skillId);
  if (!item) return null;
  if (item.deferredReason) return item.deferredReason;
  return item.readyNow
    ? `It's step ${item.stepNumber} in your learning path, and you can start it now.`
    : `It's step ${item.stepNumber} in your learning path.`;
}

export function explainSkill(input: {
  skill: SkillReadiness;
  roleName: string;
  profileEvidence?: string;
  placement: string | null;
  unlocks: string[];
}): Explanation {
  const { skill } = input;
  const lines: string[] = [];

  lines.push(
    skill.relevance === "supporting"
      ? `${skill.name} supports other skills on your path to ${input.roleName}.`
      : `${skill.name} is ${RELEVANCE_TEXT[skill.relevance]} skill for ${input.roleName}.`,
  );

  lines.push(
    input.profileEvidence
      ? `From what you shared: “${input.profileEvidence}”`
      : "Nothing in what you shared mentions this yet. That doesn't mean you can't do it.",
  );

  const required = skill.prerequisites.filter((prerequisite) => !prerequisite.optional);
  lines.push(
    required.length === 0
      ? "There is nothing you need to learn first."
      : `Learn first: ${joinNames(
          required.map(
            (prerequisite) =>
              `${prerequisite.name} (${prerequisite.met ? "done" : "not yet"})`,
          ),
        )}.`,
  );

  if (input.unlocks.length > 0) {
    lines.push(`It opens up ${joinNames(input.unlocks)}.`);
  }

  if (skill.state === "acquired") {
    lines.push("You've demonstrated it, so it has left your plan.");
  } else if (input.placement) {
    lines.push(input.placement);
  }

  return { title: `Why am I seeing ${skill.name}?`, lines };
}

export function explainProject(input: {
  project: Project;
  nameOf: (skillId: string) => string;
  acquired: Set<string>;
  dependencies: Dependency[];
  roleName: string;
  roleSkillIds: Set<string>;
  isFinale?: boolean;
}): Explanation {
  const { project, nameOf } = input;
  const lines: string[] = [];

  if (input.isFinale) {
    lines.push(
      "It's your finale: one project you can finish and publish by the end of your break.",
    );
  }

  if (project.teachesSkillIds.length === 0) {
    lines.push("It doesn't need any specific skill, so it always fits.");
  } else {
    lines.push(`It teaches ${joinNames(project.teachesSkillIds.map(nameOf))}.`);
    const onPath = project.teachesSkillIds.filter((skillId) => input.roleSkillIds.has(skillId));
    if (onPath.length > 0) {
      lines.push(
        `${joinNames(onPath.map(nameOf))} ${onPath.length === 1 ? "is" : "are"} part of the ${input.roleName} path.`,
      );
    }
  }

  const taught = new Set(project.teachesSkillIds);
  const have = [
    ...new Set(
      input.dependencies
        .filter(
          (edge) =>
            !edge.optional &&
            taught.has(edge.dependentSkillId) &&
            !taught.has(edge.prerequisiteSkillId) &&
            input.acquired.has(edge.prerequisiteSkillId),
        )
        .map((edge) => nameOf(edge.prerequisiteSkillId)),
    ),
  ].sort();
  const blockers = projectBlockers(project, input.dependencies, input.acquired).map(
    (members) => members.map(nameOf).join(" or "),
  );
  if (blockers.length > 0) {
    lines.push(`Learn first: ${joinNames(blockers)}.`);
  } else if (have.length > 0) {
    lines.push(`It builds on ${joinNames(have)}, which you already have.`);
  } else {
    lines.push("You can start it with what you have now.");
  }

  return { title: `Why am I seeing ${project.name}?`, lines };
}
