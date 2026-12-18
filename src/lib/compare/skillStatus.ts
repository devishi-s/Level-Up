import type {
  ExtractedSkill,
  SkillEvidence,
  SkillStatus,
} from "@/types/models";

const CLEAR_EVIDENCE = new Set([
  "project",
  "repository",
  "work",
  "assessment",
]);

export function statusForStudentSkill(
  skill: ExtractedSkill | undefined,
): SkillStatus {
  if (!skill || skill.evidence.length === 0) {
    return "not_found";
  }

  if (skill.confirmedByStudent) {
    return "demonstrated";
  }

  const latest = skill.evidence[skill.evidence.length - 1];
  if (latest?.sourceReference === "student-correction") {
    return skill.applicationSignal === "in_progress"
      ? "in_progress"
      : "demonstrated";
  }

  if (hasClearDemonstration(skill.evidence)) {
    return "demonstrated";
  }

  if (hasConflictingSignals(skill.evidence)) {
    return "needs_validation";
  }

  if (skill.applicationSignal === "in_progress") {
    return "in_progress";
  }

  if (skill.applicationSignal === "claimed") {
    return "claimed";
  }

  if (skill.applicationSignal === "demonstrated") {
    return "needs_validation";
  }

  return "needs_validation";
}

export function bestEvidence(
  skill: ExtractedSkill | undefined,
): SkillEvidence | undefined {
  if (!skill) {
    return undefined;
  }

  return (
    skill.evidence.find(
      (item) => item.applicationSignal === skill.applicationSignal,
    ) ?? skill.evidence[0]
  );
}

function hasConflictingSignals(evidence: SkillEvidence[]): boolean {
  const signals = new Set(evidence.map((item) => item.applicationSignal));
  return signals.size > 1;
}

function hasClearDemonstration(evidence: SkillEvidence[]): boolean {
  return evidence.some(
    (item) =>
      item.applicationSignal === "demonstrated" &&
      CLEAR_EVIDENCE.has(item.evidenceType),
  );
}
