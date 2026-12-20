import type { SkillReadiness } from "@/lib/graph/readiness";
import { joinNames } from "@/lib/text";

export interface UnlockReport {
  demonstrated: string[];
  unlocked: string[];
}

export function unlockReport(
  before: SkillReadiness[],
  after: SkillReadiness[],
): UnlockReport {
  const previous = new Map(before.map((skill) => [skill.skillId, skill]));
  const demonstrated: string[] = [];
  const unlocked: string[] = [];
  for (const skill of after) {
    const was = previous.get(skill.skillId);
    if (skill.state === "acquired") {
      if (was?.state !== "acquired") demonstrated.push(skill.name);
    } else if (
      skill.missingPrerequisites.length === 0 &&
      (was?.missingPrerequisites.length ?? 0) > 0
    ) {
      unlocked.push(skill.name);
    }
  }
  return { demonstrated: demonstrated.sort(), unlocked: unlocked.sort() };
}

export function unlockMessage(report: UnlockReport): string[] {
  if (report.demonstrated.length === 0 && report.unlocked.length === 0) return [];
  const lines: string[] = [];
  if (report.demonstrated.length > 0) {
    lines.push(`You demonstrated ${joinNames(report.demonstrated)}.`);
  }
  lines.push(
    report.unlocked.length > 0
      ? `That unlocked ${joinNames(report.unlocked)}, so you can start ${
          report.unlocked.length === 1 ? "it" : "them"
        } now.`
      : "Nothing new is unlocked yet. Each step brings the next one closer.",
  );
  return lines;
}
