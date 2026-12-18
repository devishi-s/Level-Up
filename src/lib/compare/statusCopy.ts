import type { SkillStatus } from "@/types/models";

export const NOT_FOUND_EXPLANATION =
  "No evidence in the supplied information. This does not mean you cannot do this.";

export const STATUS_EXPLANATIONS: Record<SkillStatus, string> = {
  demonstrated: "Clear evidence of use in a project, repository, work, or assessment.",
  claimed: "Listed in the supplied information, with little evidence of application yet.",
  in_progress: "Marked as currently being learned or practised.",
  not_found: NOT_FOUND_EXPLANATION,
  needs_validation: "The evidence is ambiguous, so this needs a quick check.",
};

export function statusExplanation(status: SkillStatus): string {
  return STATUS_EXPLANATIONS[status];
}
