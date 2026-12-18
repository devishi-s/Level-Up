import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { resolveSkillId } from "@/lib/taxonomy/aliases";
import type {
  ApplicationSignal,
  ExtractedProfile,
  ExtractedSkill,
} from "@/types/models";

export interface ManualSkillInput {
  skill: string;
  applicationSignal?: ApplicationSignal;
  note?: string;
}

export function ingestManualSkills(entries: ManualSkillInput[]): ExtractedProfile {
  const graph = loadSkillGraph();
  const warnings: string[] = [];
  const grouped = new Map<string, ExtractedSkill>();

  for (const entry of entries) {
    const skillId = resolveSkillId(entry.skill, graph.aliasIndex);
    if (!skillId) {
      warnings.push(`Unknown skill skipped: ${entry.skill}`);
      continue;
    }

    const skill = graph.skills.find((item) => item.id === skillId);
    const signal = entry.applicationSignal ?? "claimed";
    const evidence = {
      skillId,
      evidenceType: signal === "demonstrated" ? "project" : "self_report",
      applicationSignal: signal,
      sourceReference: "manual-entry",
      excerpt: entry.note?.trim() || `Entered manually as ${signal.replace("_", " ")}.`,
      confidence: signal === "demonstrated" ? 0.8 : signal === "in_progress" ? 0.55 : 0.7,
    } as const;

    const existing = grouped.get(skillId);
    if (existing) {
      existing.evidence.push(evidence);
      if (signal === "demonstrated") {
        existing.applicationSignal = "demonstrated";
      }
    } else {
      grouped.set(skillId, {
        skillId,
        name: skill?.name ?? skillId,
        applicationSignal: signal,
        evidence: [evidence],
      });
    }
  }

  return {
    sourceType: "manual",
    sourceReference: "manual-entry",
    skills: [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name)),
    warnings,
  };
}
