import {
  studentSampleText,
  targetAiEngineerSampleText,
} from "@/fixtures/sampleProfiles";
import { correctedStudentProfile } from "@/lib/compare/corrections";
import { bestEvidence, statusForStudentSkill } from "@/lib/compare/skillStatus";
import { statusExplanation } from "@/lib/compare/statusCopy";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { ingestPastedText } from "@/lib/ingest/paste";
import { progressOverride } from "@/lib/progress/milestones";
import type { ProgressEvent } from "@/types/models";
import type {
  CorrectionKind,
  ExtractedProfile,
  ExtractedSkill,
  RoleSkillRef,
  SkillCorrection,
  SkillStatus,
  StudentProfile,
  TargetRelevance,
} from "@/types/models";

export interface Provenance {
  sourceReference: string;
  excerpt: string;
}

export interface ComparedSkill {
  skillId: string;
  name: string;
  relevance: TargetRelevance;
  status: SkillStatus;
  explanation: string;
  studentProvenance: Provenance | null;
  targetProvenance: Provenance | null;
  removedByStudent: boolean;
}

export interface ComparisonGroup {
  relevance: TargetRelevance;
  label: string;
  skills: ComparedSkill[];
}

export interface ComparisonResult {
  roleId: string;
  roleName: string;
  groups: ComparisonGroup[];
  skills: ComparedSkill[];
}

const GROUP_LABELS: Record<TargetRelevance, string> = {
  foundational: "Foundational",
  commonly_useful: "Commonly useful",
  specialised: "Specialised",
};

const GROUP_ORDER: TargetRelevance[] = [
  "foundational",
  "commonly_useful",
  "specialised",
];

export function compareProfiles(
  student: StudentProfile,
  target: ExtractedProfile,
  roleId = "ai-ml-engineer",
  progress: ProgressEvent[] = [],
): ComparisonResult {
  const graph = loadSkillGraph();
  const role = graph.roles.find((item) => item.id === roleId) ?? graph.roles[0];
  const names = new Map(graph.skills.map((skill) => [skill.id, skill.name]));
  const corrected = correctedStudentProfile(student);
  const studentSkills = new Map(
    corrected.skills.map((skill) => [skill.skillId, skill]),
  );
  const targetSkills = new Map(
    target.skills.map((skill) => [skill.skillId, skill]),
  );
  const latestCorrection = latestCorrectionBySkill(student.corrections);

  const relevant = targetRelevantSkills(role.skills, target.skills);
  const skills = relevant.map((ref) => {
    const studentSkill = studentSkills.get(ref.skillId);
    const targetSkill = targetSkills.get(ref.skillId);
    const status =
      progressOverride(progress, ref.skillId) ?? statusForStudentSkill(studentSkill);
    const removedByStudent =
      latestCorrection.get(ref.skillId) === "remove_extraction" && !studentSkill;

    return {
      skillId: ref.skillId,
      name: names.get(ref.skillId) ?? ref.skillId,
      relevance: ref.relevance,
      status,
      explanation: removedByStudent
        ? "The earlier extraction was removed. No evidence remains in the supplied information. This does not mean you cannot do this."
        : statusExplanation(status),
      studentProvenance: provenanceFor(studentSkill),
      targetProvenance: provenanceFor(targetSkill) ?? {
        sourceReference: `role:${role.id}`,
        excerpt: `Included as a ${GROUP_LABELS[ref.relevance].toLowerCase()} skill for ${role.name}.`,
      },
      removedByStudent,
    };
  });

  return {
    roleId: role.id,
    roleName: role.name,
    skills,
    groups: GROUP_ORDER.map((relevance) => ({
      relevance,
      label: GROUP_LABELS[relevance],
      skills: skills.filter((skill) => skill.relevance === relevance),
    })),
  };
}

export function sampleStudentProfile(): StudentProfile {
  return {
    id: "sample-student",
    sources: ["pasted_text"],
    education: ["B.Tech CSE, second year"],
    experience: [],
    preferences: [],
    availableWeeklyHours: 8,
    extracted: ingestPastedText(studentSampleText, {
      sourceReference: "fixture:student",
    }),
    corrections: [],
  };
}

/** A target built from a career role in the skill graph, used instead of a person's profile. */
export function roleTargetProfile(roleId: string): ExtractedProfile {
  const graph = loadSkillGraph();
  const role = graph.roles.find((item) => item.id === roleId) ?? graph.roles[0];
  const names = new Map(graph.skills.map((skill) => [skill.id, skill.name]));
  const sourceReference = `role:${role.id}`;
  return {
    sourceType: "role_model",
    sourceReference,
    skills: role.skills.map((ref) => ({
      skillId: ref.skillId,
      name: names.get(ref.skillId) ?? ref.skillId,
      applicationSignal: "demonstrated",
      evidence: [
        {
          skillId: ref.skillId,
          evidenceType: "work",
          applicationSignal: "demonstrated",
          sourceReference,
          excerpt: `Listed as a ${GROUP_LABELS[ref.relevance].toLowerCase()} skill for ${role.name}.`,
          confidence: 1,
        },
      ],
    })),
    warnings: [],
  };
}

export function sampleTargetProfile(): ExtractedProfile {
  return ingestPastedText(targetAiEngineerSampleText, {
    sourceReference: "fixture:target-ai-engineer",
  });
}

function targetRelevantSkills(
  roleSkills: RoleSkillRef[],
  targetSkills: ExtractedSkill[],
): RoleSkillRef[] {
  const seen = new Set(roleSkills.map((skill) => skill.skillId));
  const extra = targetSkills
    .filter((skill) => !seen.has(skill.skillId))
    .map((skill) => ({
      skillId: skill.skillId,
      relevance: "specialised" as const,
    }));

  return [...roleSkills, ...extra];
}

function latestCorrectionBySkill(
  corrections: SkillCorrection[],
): Map<string, CorrectionKind> {
  const latest = new Map<string, CorrectionKind>();
  for (const correction of corrections) {
    latest.set(correction.skillId, correction.kind);
  }
  return latest;
}

function provenanceFor(
  skill: ExtractedSkill | undefined,
): Provenance | null {
  const correctionEvidence = skill?.evidence.filter(
    (item) => item.sourceReference === "student-correction",
  );
  const evidence = correctionEvidence?.at(-1) ?? bestEvidence(skill);
  if (!evidence) {
    return null;
  }

  return {
    sourceReference: evidence.sourceReference,
    excerpt: evidence.excerpt,
  };
}
