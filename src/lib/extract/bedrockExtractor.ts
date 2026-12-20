import { ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { bedrockClient } from "@/lib/aws/clients";
import { bedrockEnabled, bedrockModelId } from "@/lib/aws/config";
import { confidenceFor } from "@/lib/extract/context";
import type { TextExtractionInput } from "@/lib/extract/types";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import type {
  ApplicationSignal,
  EvidenceType,
  ExtractedProfile,
  ExtractedSkill,
  Skill,
  SkillEvidence,
} from "@/types/models";

const MAX_INPUT_CHARS = 12_000;
const TIMEOUT_MS = 15_000;
const SIGNALS: ApplicationSignal[] = ["claimed", "in_progress", "demonstrated"];
const SIGNAL_RANK: Record<ApplicationSignal, number> = {
  claimed: 1,
  in_progress: 2,
  demonstrated: 3,
};
const EVIDENCE_FOR_SIGNAL: Record<ApplicationSignal, EvidenceType> = {
  demonstrated: "project",
  in_progress: "course",
  claimed: "self_report",
};

function normalise(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function buildPrompt(text: string, skills: Skill[]): string {
  const catalogue = skills
    .map((skill) => `- ${skill.id}: ${skill.name}${skill.aliases.length ? ` (${skill.aliases.join(", ")})` : ""}`)
    .join("\n");
  return [
    "Find which of these skills the profile below shows. Use only ids from the list.",
    catalogue,
    "",
    'For each skill give "signal": "demonstrated" if it was used in a project, job or repository,',
    '"in_progress" if the person is currently learning it, or "claimed" if it is only listed.',
    'Give "excerpt": one short sentence copied word for word from the profile that shows the skill.',
    'Reply with JSON only, in this shape: {"skills":[{"skillId":"...","signal":"...","excerpt":"..."}]}',
    "",
    "Profile:",
    text.slice(0, MAX_INPUT_CHARS),
  ].join("\n");
}

/**
 * Keeps only suggestions that name a known skill, use a valid signal, and quote text
 * that really appears in the source, so the model cannot invent evidence.
 */
export function parseBedrockSkills(
  reply: string,
  sourceText: string,
  sourceReference: string,
  skills: Skill[],
): SkillEvidence[] {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start === -1 || end <= start) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(reply.slice(start, end + 1));
  } catch {
    return [];
  }
  const items = (parsed as { skills?: unknown }).skills;
  if (!Array.isArray(items)) return [];

  const known = new Set(skills.map((skill) => skill.id));
  const haystack = normalise(sourceText);
  const evidence: SkillEvidence[] = [];
  for (const item of items) {
    if (typeof item !== "object" || item === null) continue;
    const { skillId, signal, excerpt } = item as Record<string, unknown>;
    if (typeof skillId !== "string" || !known.has(skillId)) continue;
    if (typeof signal !== "string" || !SIGNALS.includes(signal as ApplicationSignal)) continue;
    if (typeof excerpt !== "string") continue;
    const quote = excerpt.trim();
    if (quote.length < 3 || !haystack.includes(normalise(quote))) continue;
    const applicationSignal = signal as ApplicationSignal;
    const evidenceType = EVIDENCE_FOR_SIGNAL[applicationSignal];
    evidence.push({
      skillId,
      evidenceType,
      applicationSignal,
      sourceReference,
      excerpt: quote.length > 220 ? `${quote.slice(0, 217)}...` : quote,
      confidence: Math.round(confidenceFor(applicationSignal, evidenceType) * 90) / 100,
    });
  }
  return evidence;
}

export function mergeEvidence(
  base: ExtractedProfile,
  extra: SkillEvidence[],
  skills: Skill[],
): ExtractedProfile {
  if (extra.length === 0) return base;
  const names = new Map(skills.map((skill) => [skill.id, skill.name]));
  const merged = new Map<string, ExtractedSkill>(
    base.skills.map((skill) => [skill.skillId, { ...skill, evidence: [...skill.evidence] }]),
  );
  for (const item of extra) {
    const existing = merged.get(item.skillId);
    if (!existing) {
      merged.set(item.skillId, {
        skillId: item.skillId,
        name: names.get(item.skillId) ?? item.skillId,
        applicationSignal: item.applicationSignal,
        evidence: [item],
      });
      continue;
    }
    if (!existing.evidence.some((e) => normalise(e.excerpt) === normalise(item.excerpt))) {
      existing.evidence.push(item);
    }
    if (SIGNAL_RANK[item.applicationSignal] > SIGNAL_RANK[existing.applicationSignal]) {
      existing.applicationSignal = item.applicationSignal;
    }
  }
  const mergedSkills = [...merged.values()].sort((a, b) => a.name.localeCompare(b.name));
  return {
    ...base,
    skills: mergedSkills,
    warnings: mergedSkills.length > 0
      ? base.warnings.filter((warning) => !warning.startsWith("No taxonomy skills"))
      : base.warnings,
  };
}

/** Adds Bedrock suggestions to a rule-based result. Any failure returns the base result. */
export async function enhanceWithBedrock(
  input: TextExtractionInput,
  base: ExtractedProfile,
): Promise<ExtractedProfile> {
  if (!bedrockEnabled() || !input.text.trim()) return base;
  const skills = loadSkillGraph().skills;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await bedrockClient().send(
      new ConverseCommand({
        modelId: bedrockModelId(),
        messages: [{ role: "user", content: [{ text: buildPrompt(input.text, skills) }] }],
        inferenceConfig: { maxTokens: 1500, temperature: 0 },
      }),
      { abortSignal: abort.signal },
    );
    const reply = (response.output?.message?.content ?? [])
      .map((block) => ("text" in block && block.text ? block.text : ""))
      .join("");
    return mergeEvidence(
      base,
      parseBedrockSkills(reply, input.text, input.sourceReference, skills),
      skills,
    );
  } catch (error) {
    console.warn("Bedrock extraction skipped", error);
    return base;
  } finally {
    clearTimeout(timer);
  }
}
