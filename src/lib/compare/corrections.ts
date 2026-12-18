import { loadSkillGraph } from "@/lib/graph/loadGraph";
import type {
  ExtractedProfile,
  ExtractedSkill,
  SkillCorrection,
  SkillEvidence,
  StudentProfile,
} from "@/types/models";

export function applyCorrections(
  extracted: ExtractedProfile,
  corrections: SkillCorrection[],
): ExtractedProfile {
  const graph = loadSkillGraph();
  const names = new Map(graph.skills.map((skill) => [skill.id, skill.name]));
  const skills = new Map(
    extracted.skills.map((skill) => [skill.skillId, cloneSkill(skill)]),
  );

  for (const correction of corrections) {
    if (correction.kind === "remove_extraction") {
      skills.delete(correction.skillId);
      continue;
    }

    const signal =
      correction.kind === "confirm_known" ? "demonstrated" : "in_progress";
    const evidence = correctionEvidence(correction, signal);
    const existing = skills.get(correction.skillId);

    if (existing) {
      existing.applicationSignal = signal;
      existing.evidence = [...existing.evidence, evidence];
      existing.confirmedByStudent = correction.kind === "confirm_known";
    } else {
      skills.set(correction.skillId, {
        skillId: correction.skillId,
        name: names.get(correction.skillId) ?? correction.skillId,
        applicationSignal: signal,
        evidence: [evidence],
        confirmedByStudent: correction.kind === "confirm_known",
      });
    }
  }

  return {
    ...extracted,
    skills: [...skills.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function correctedStudentProfile(student: StudentProfile): ExtractedProfile {
  return applyCorrections(student.extracted, student.corrections);
}

export function addCorrection(
  student: StudentProfile,
  correction: Omit<SkillCorrection, "createdAt"> & { createdAt?: string },
): StudentProfile {
  const note = correction.note.trim();
  if (correction.kind === "confirm_known" && !note) {
    throw new Error("Confirming a skill needs evidence or a note.");
  }

  return {
    ...student,
    corrections: [
      ...student.corrections,
      {
        skillId: correction.skillId,
        kind: correction.kind,
        note,
        createdAt: correction.createdAt ?? new Date().toISOString(),
      },
    ],
  };
}

function correctionEvidence(
  correction: SkillCorrection,
  signal: "demonstrated" | "in_progress",
): SkillEvidence {
  const fallback =
    correction.kind === "confirm_known"
      ? "Student confirmed they already know this."
      : "Student marked this skill as in progress.";

  return {
    skillId: correction.skillId,
    evidenceType: correction.kind === "confirm_known" ? "assessment" : "self_report",
    applicationSignal: signal,
    sourceReference: "student-correction",
    excerpt: correction.note || fallback,
    confidence: correction.kind === "confirm_known" ? 0.9 : 0.7,
  };
}

function cloneSkill(skill: ExtractedSkill): ExtractedSkill {
  return {
    ...skill,
    evidence: skill.evidence.map((item) => ({ ...item })),
  };
}
