import { SCORE_FACTORS, SCORE_WEIGHTS, type ScoreFactor } from "@/lib/scoring/weights";
import type { SkillReadiness } from "@/lib/graph/readiness";
import type { Dependency, Skill, SkillLevel, TargetRelevance } from "@/types/models";

export interface ScoreFactors {
  relevance: number;
  readiness: number;
  gap: number;
  leverage: number;
  feasibility: number;
  evidenceValue: number;
}

export interface RankedAction {
  skillId: string;
  name: string;
  state: SkillReadiness["state"];
  status: SkillReadiness["status"];
  score: number;
  factors: ScoreFactors;
  weights: typeof SCORE_WEIGHTS;
  missingPrerequisites: string[];
  explanation: string;
}

const RELEVANCE_SCORE: Record<TargetRelevance | "supporting", number> = {
  foundational: 1,
  commonly_useful: 0.75,
  specialised: 0.5,
  supporting: 0.35,
};

const LEVEL_EFFORT: Record<SkillLevel, number> = {
  beginner: 1,
  intermediate: 0.72,
  advanced: 0.45,
};

export function rankNextActions(input: {
  readiness: SkillReadiness[];
  skills: Skill[];
  dependencies: Dependency[];
  hoursPerWeek: number;
  evidenceBySkill: Map<string, string>;
  roleName: string;
}): RankedAction[] {
  const skillById = new Map(input.skills.map((skill) => [skill.id, skill]));
  const candidates = input.readiness.filter((item) => item.state !== "acquired");
  const leverageRaw = new Map(
    candidates.map((item) => [
      item.skillId,
      downstreamCount(item.skillId, input.dependencies, input.readiness),
    ]),
  );
  const maxLeverage = Math.max(1, ...leverageRaw.values());

  const ranked = candidates.map((item) => {
    const skill = skillById.get(item.skillId);
    const factors: ScoreFactors = {
      relevance: RELEVANCE_SCORE[item.relevance],
      readiness: readinessFactor(item.state),
      gap: gapFactor(item.status),
      leverage: round((leverageRaw.get(item.skillId) ?? 0) / maxLeverage),
      feasibility: feasibilityFactor(skill?.level ?? "beginner", input.hoursPerWeek),
      evidenceValue: evidenceFactor(item.status),
    };
    const score = round(
      SCORE_FACTORS.reduce(
        (total, factor) => total + SCORE_WEIGHTS[factor] * factors[factor],
        0,
      ),
      4,
    );

    return {
      skillId: item.skillId,
      name: item.name,
      state: item.state,
      status: item.status,
      score,
      factors,
      weights: SCORE_WEIGHTS,
      missingPrerequisites: item.missingPrerequisites,
      explanation: explainAction({
        item,
        factors,
        score,
        hoursPerWeek: input.hoursPerWeek,
        evidence: input.evidenceBySkill.get(item.skillId),
        prerequisiteEvidence: input.evidenceBySkill,
        roleName: input.roleName,
        unlocked: unlockedNames(item.skillId, input.dependencies, input.readiness),
      }),
    };
  });

  return ranked.sort(compareActions);
}

export function compareActions(a: RankedAction, b: RankedAction): number {
  const tier = tierFor(a.state) - tierFor(b.state);
  if (tier !== 0) {
    return tier;
  }
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  return a.skillId.localeCompare(b.skillId);
}

function tierFor(state: SkillReadiness["state"]): number {
  if (state === "ready") return 0;
  if (state === "in_progress") return 1;
  if (state === "optional") return 2;
  return 3;
}

function readinessFactor(state: SkillReadiness["state"]): number {
  if (state === "ready") return 1;
  if (state === "in_progress") return 0.85;
  if (state === "optional") return 0.55;
  return 0.2;
}

function gapFactor(status: SkillReadiness["status"]): number {
  if (status === "not_found") return 1;
  if (status === "claimed") return 0.8;
  if (status === "needs_validation") return 0.7;
  if (status === "in_progress") return 0.45;
  return 0;
}

function evidenceFactor(status: SkillReadiness["status"]): number {
  if (status === "not_found") return 0.9;
  if (status === "needs_validation") return 0.85;
  if (status === "claimed") return 0.75;
  if (status === "in_progress") return 0.65;
  return 0.2;
}

function feasibilityFactor(level: SkillLevel, hoursPerWeek: number): number {
  const hours = Math.max(1, hoursPerWeek);
  const hourFactor = hours >= 8 ? 1 : hours >= 4 ? 0.8 : 0.55;
  return round(LEVEL_EFFORT[level] * hourFactor);
}

function downstreamCount(
  skillId: string,
  dependencies: Dependency[],
  readiness: SkillReadiness[],
): number {
  const visible = new Set(readiness.map((item) => item.skillId));
  const seen = new Set<string>();
  const stack = [skillId];

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const edge of dependencies) {
      if (
        edge.prerequisiteSkillId === current &&
        !edge.optional &&
        visible.has(edge.dependentSkillId) &&
        !seen.has(edge.dependentSkillId)
      ) {
        seen.add(edge.dependentSkillId);
        stack.push(edge.dependentSkillId);
      }
    }
  }

  return seen.size;
}

function unlockedNames(
  skillId: string,
  dependencies: Dependency[],
  readiness: SkillReadiness[],
): string[] {
  const names = new Map(readiness.map((item) => [item.skillId, item.name]));
  return dependencies
    .filter(
      (edge) =>
        edge.prerequisiteSkillId === skillId &&
        !edge.optional &&
        names.has(edge.dependentSkillId),
    )
    .map((edge) => names.get(edge.dependentSkillId) ?? edge.dependentSkillId)
    .sort();
}

function explainAction(input: {
  item: SkillReadiness;
  factors: ScoreFactors;
  score: number;
  hoursPerWeek: number;
  evidence?: string;
  prerequisiteEvidence: Map<string, string>;
  roleName: string;
  unlocked: string[];
}): string {
  const met = input.item.prerequisites
    .filter((prerequisite) => !prerequisite.optional && prerequisite.met)
    .map((prerequisite) => {
      const excerpt = input.prerequisiteEvidence.get(prerequisite.skillId);
      return excerpt
        ? `${prerequisite.name} (“${excerpt}”)`
        : prerequisite.name;
    });
  const evidenceText = input.evidence
    ? ` Current evidence: “${input.evidence}”.`
    : " No student evidence is stored for this skill yet.";
  const prerequisiteText =
    input.item.missingPrerequisites.length > 0
      ? ` Still blocked by ${input.item.missingPrerequisites.join(", ")}.`
      : met.length > 0
        ? ` Required prerequisites already demonstrated: ${met.join(", ")}.`
        : " It has no required prerequisites.";
  const unlockText =
    input.unlocked.length > 0
      ? ` It unlocks ${input.unlocked.join(", ")}.`
      : " It does not unlock another visible skill by itself.";
  const factorText = SCORE_FACTORS.map(
    (factor) => `${factorLabel(factor)} ${input.factors[factor].toFixed(2)}`,
  ).join(", ");

  return `${input.item.name} is a candidate because its graph state is ${labelState(input.item.state)} and its comparison status is ${labelStatus(input.item.status)}.${evidenceText}${prerequisiteText}${unlockText} Relevance is ${input.item.relevance.replace("_", " ")} for ${input.roleName}. With ${input.hoursPerWeek} hours per week, the factors are ${factorText}. Weighted score ${input.score.toFixed(4)}.`;
}

function factorLabel(factor: ScoreFactor): string {
  return factor === "evidenceValue" ? "evidence value" : factor;
}

function labelState(state: SkillReadiness["state"]): string {
  return state.replace("_", " ");
}

function labelStatus(status: SkillReadiness["status"]): string {
  return status.replace("_", " ");
}

function round(value: number, digits = 2): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}
