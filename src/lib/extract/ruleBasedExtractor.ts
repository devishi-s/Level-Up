import { loadSkillGraph } from "@/lib/graph/loadGraph";
import {
  confidenceFor,
  inferEvidenceType,
  inferSignal,
  splitIntoChunks,
} from "@/lib/extract/context";
import type { SkillExtractor, TextExtractionInput } from "@/lib/extract/types";
import { normalizeAlias } from "@/lib/taxonomy/aliases";
import type {
  ApplicationSignal,
  ExtractedProfile,
  ExtractedSkill,
  Skill,
  SkillEvidence,
} from "@/types/models";

const GENERIC_ALIASES = new Set([
  "ml",
  "dl",
  "py",
  "pd",
  "np",
  "api",
  "apis",
  "rest",
  "cloud",
  "logs",
  "grid",
  "next",
  "metrics",
  "features",
  "evaluation",
  "notebook",
]);

const SIGNAL_RANK: Record<ApplicationSignal, number> = {
  claimed: 1,
  in_progress: 2,
  demonstrated: 3,
};

interface AliasPattern {
  skillId: string;
  alias: string;
  pattern: RegExp;
}

export class RuleBasedExtractor implements SkillExtractor {
  readonly name = "rule-based";

  constructor(private readonly skills: Skill[] = loadSkillGraph().skills) {}

  extractFromText(input: TextExtractionInput): ExtractedProfile {
    const patterns = buildAliasPatterns(this.skills);
    const skillNames = new Map(this.skills.map((skill) => [skill.id, skill.name]));
    const found = new Map<string, SkillEvidence[]>();

    for (const chunk of splitIntoChunks(input.text)) {
      const signal = inferSignal(chunk);
      const evidenceType = inferEvidenceType(chunk, signal);
      const matches = findSkillMatches(chunk.text, patterns);

      for (const skillId of matches) {
        const evidence: SkillEvidence = {
          skillId,
          evidenceType,
          applicationSignal: signal,
          sourceReference: input.sourceReference,
          excerpt: clipExcerpt(chunk.text),
          confidence: confidenceFor(signal, evidenceType),
        };
        const list = found.get(skillId) ?? [];
        list.push(evidence);
        found.set(skillId, list);
      }
    }

    const skills: ExtractedSkill[] = [...found.entries()]
      .map(([skillId, evidence]) => ({
        skillId,
        name: skillNames.get(skillId) ?? skillId,
        applicationSignal: strongestSignal(evidence),
        evidence,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      sourceType: input.sourceType,
      sourceReference: input.sourceReference,
      skills,
      warnings: skills.length === 0 ? ["No taxonomy skills were found in this input."] : [],
    };
  }
}

export const ruleBasedExtractor = new RuleBasedExtractor();

function buildAliasPatterns(skills: Skill[]): AliasPattern[] {
  const patterns: AliasPattern[] = [];

  for (const skill of skills) {
    const aliases = [skill.name, skill.id, ...skill.aliases];
    for (const alias of aliases) {
      const normalized = normalizeAlias(alias);
      if (!normalized || GENERIC_ALIASES.has(normalized)) {
        continue;
      }
      patterns.push({
        skillId: skill.id,
        alias: normalized,
        pattern: aliasToPattern(alias),
      });
    }
  }

  return patterns.sort((a, b) => b.alias.length - a.alias.length);
}

function aliasToPattern(alias: string): RegExp {
  const escaped = alias
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\\ /g, "[\\s-]+")
    .replace(/\\\./g, "\\.?");
  return new RegExp(`(?:^|[^a-z0-9])(${escaped})(?=$|[^a-z0-9])`, "ig");
}

function findSkillMatches(text: string, patterns: AliasPattern[]): string[] {
  const matched = new Set<string>();
  const consumed = new Array(text.length).fill(false);

  for (const item of patterns) {
    item.pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = item.pattern.exec(text)) !== null) {
      const value = match[1] ?? match[0];
      const start = match.index + match[0].indexOf(value);
      const end = start + value.length;
      if (rangeFree(consumed, start, end)) {
        markRange(consumed, start, end);
        matched.add(item.skillId);
      }
    }
  }

  return [...matched];
}

function rangeFree(consumed: boolean[], start: number, end: number): boolean {
  for (let i = start; i < end; i += 1) {
    if (consumed[i]) {
      return false;
    }
  }
  return true;
}

function markRange(consumed: boolean[], start: number, end: number): void {
  for (let i = start; i < end; i += 1) {
    consumed[i] = true;
  }
}

function strongestSignal(evidence: SkillEvidence[]): ApplicationSignal {
  return evidence.reduce<ApplicationSignal>((best, item) => {
    return SIGNAL_RANK[item.applicationSignal] > SIGNAL_RANK[best]
      ? item.applicationSignal
      : best;
  }, "claimed");
}

function clipExcerpt(text: string): string {
  return text.length > 220 ? `${text.slice(0, 217)}...` : text;
}
