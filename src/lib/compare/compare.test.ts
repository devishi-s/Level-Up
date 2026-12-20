import { describe, expect, it } from "vitest";
import {
  compareProfiles,
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { addCorrection } from "@/lib/compare/corrections";
import { statusForStudentSkill } from "@/lib/compare/skillStatus";
import { NOT_FOUND_EXPLANATION, statusExplanation } from "@/lib/compare/statusCopy";
import type { ExtractedSkill, StudentProfile } from "@/types/models";

function skill(
  partial: Partial<ExtractedSkill> & Pick<ExtractedSkill, "applicationSignal">,
): ExtractedSkill {
  return {
    skillId: "python-basics",
    name: "Python basics",
    evidence: [
      {
        skillId: "python-basics",
        evidenceType: "project",
        applicationSignal: partial.applicationSignal,
        sourceReference: "test",
        excerpt: "Built a Python dashboard.",
        confidence: 0.88,
      },
    ],
    ...partial,
  };
}

function statusOf(
  comparison: ReturnType<typeof compareProfiles>,
  skillId: string,
) {
  return comparison.skills.find((item) => item.skillId === skillId)?.status;
}

describe("skill status rules", () => {
  it("marks clear project evidence as demonstrated", () => {
    expect(statusForStudentSkill(skill({ applicationSignal: "demonstrated" }))).toBe(
      "demonstrated",
    );
  });

  it("marks a listed skill with little application as claimed", () => {
    expect(
      statusForStudentSkill(
        skill({
          applicationSignal: "claimed",
          evidence: [
            {
              skillId: "javascript",
              evidenceType: "self_report",
              applicationSignal: "claimed",
              sourceReference: "test",
              excerpt: "Skills: JS",
              confidence: 0.62,
            },
          ],
        }),
      ),
    ).toBe("claimed");
  });

  it("marks a skill the student is learning as in progress", () => {
    expect(
      statusForStudentSkill(skill({ applicationSignal: "in_progress" })),
    ).toBe("in_progress");
  });

  it("marks a missing skill as not found without saying the student cannot do it", () => {
    expect(statusForStudentSkill(undefined)).toBe("not_found");
    expect(statusExplanation("not_found")).toBe(NOT_FOUND_EXPLANATION);
    expect(NOT_FOUND_EXPLANATION.toLowerCase()).not.toMatch(
      /you don't know|you do not know|doesn't know|does not know/,
    );
  });

  it("asks for validation when demonstrated evidence is only a self report", () => {
    expect(
      statusForStudentSkill(
        skill({
          applicationSignal: "demonstrated",
          evidence: [
            {
              skillId: "python-basics",
              evidenceType: "self_report",
              applicationSignal: "demonstrated",
              sourceReference: "test",
              excerpt: "I am good at Python.",
              confidence: 0.78,
            },
          ],
        }),
      ),
    ).toBe("needs_validation");
  });

  it("asks for validation when claimed and in-progress evidence conflict", () => {
    expect(
      statusForStudentSkill(
        skill({
          applicationSignal: "in_progress",
          evidence: [
            {
              skillId: "pandas",
              evidenceType: "self_report",
              applicationSignal: "claimed",
              sourceReference: "test",
              excerpt: "Skills: Pandas",
              confidence: 0.62,
            },
            {
              skillId: "pandas",
              evidenceType: "self_report",
              applicationSignal: "in_progress",
              sourceReference: "test",
              excerpt: "Currently learning Pandas.",
              confidence: 0.52,
            },
          ],
        }),
      ),
    ).toBe("needs_validation");
  });

  it("treats a project as demonstrated even if the skill was also listed", () => {
    expect(
      statusForStudentSkill(
        skill({
          applicationSignal: "demonstrated",
          evidence: [
            {
              skillId: "python-basics",
              evidenceType: "self_report",
              applicationSignal: "claimed",
              sourceReference: "test",
              excerpt: "Skills: Python",
              confidence: 0.62,
            },
            {
              skillId: "python-basics",
              evidenceType: "project",
              applicationSignal: "demonstrated",
              sourceReference: "test",
              excerpt: "Built a Python dashboard.",
              confidence: 0.88,
            },
          ],
        }),
      ),
    ).toBe("demonstrated");
  });
});

describe("sample profile comparison", () => {
  it("compares the two sample profiles with grouped target skills and provenance", () => {
    const comparison = compareProfiles(
      sampleStudentProfile(),
      sampleTargetProfile(),
    );

    expect(comparison.groups.map((group) => group.label)).toEqual([
      "Foundational",
      "Commonly useful",
      "Specialised",
    ]);
    expect(statusOf(comparison, "python-basics")).toBe("demonstrated");
    expect(statusOf(comparison, "git-github")).toBe("claimed");
    expect(statusOf(comparison, "pandas")).toBe("in_progress");
    expect(statusOf(comparison, "scikit-learn")).toBe("not_found");
    expect(statusOf(comparison, "command-line")).toBe("not_found");

    const python = comparison.skills.find((item) => item.skillId === "python-basics");
    expect(python?.studentProvenance?.sourceReference).toBe("fixture:student");
    expect(python?.studentProvenance?.excerpt).toBeTruthy();
    expect(python?.targetProvenance?.sourceReference).toBe(
      "fixture:target-ai-engineer",
    );

    const sklearn = comparison.skills.find((item) => item.skillId === "scikit-learn");
    expect(sklearn?.studentProvenance).toBeNull();
    expect(sklearn?.explanation).toBe(NOT_FOUND_EXPLANATION);
    expect(sklearn?.targetProvenance?.excerpt).toBeTruthy();

    for (const item of comparison.skills) {
      expect(item.explanation.toLowerCase()).not.toMatch(
        /you don't know|you do not know/,
      );
    }
  });
});

describe("corrections", () => {
  it("stores a confirmation on the profile and marks the skill demonstrated", () => {
    const updated = addCorrection(sampleStudentProfile(), {
      skillId: "scikit-learn",
      kind: "confirm_known",
      note: "Used sklearn in a course mini-project.",
      createdAt: "2026-12-18T00:00:00.000Z",
    });

    expect(updated.corrections).toHaveLength(1);
    expect(updated.corrections[0]?.kind).toBe("confirm_known");
    expect(updated.corrections[0]?.note).toContain("sklearn");

    const comparison = compareProfiles(updated, sampleTargetProfile());
    const sklearn = comparison.skills.find((item) => item.skillId === "scikit-learn");
    expect(sklearn?.status).toBe("demonstrated");
    expect(sklearn?.studentProvenance?.sourceReference).toBe("student-correction");
    expect(sklearn?.studentProvenance?.excerpt).toContain("mini-project");
  });

  it("marks a skill as in progress and stores that correction", () => {
    const updated = addCorrection(sampleStudentProfile(), {
      skillId: "sql-basics",
      kind: "mark_in_progress",
      note: "Started SQL exercises this week.",
      createdAt: "2026-12-18T00:00:00.000Z",
    });

    const comparison = compareProfiles(updated, sampleTargetProfile());
    expect(statusOf(comparison, "sql-basics")).toBe("in_progress");
    expect(updated.corrections[0]?.kind).toBe("mark_in_progress");
  });

  it("removes a wrong extraction and returns the skill to not found", () => {
    const student: StudentProfile = sampleStudentProfile();
    expect(
      student.extracted.skills.some((item) => item.skillId === "javascript"),
    ).toBe(true);

    const updated = addCorrection(student, {
      skillId: "python-basics",
      kind: "remove_extraction",
      note: "",
      createdAt: "2026-12-18T00:00:00.000Z",
    });

    const comparison = compareProfiles(updated, sampleTargetProfile());
    const python = comparison.skills.find((item) => item.skillId === "python-basics");
    expect(python?.status).toBe("not_found");
    expect(python?.removedByStudent).toBe(true);
    expect(python?.studentProvenance).toBeNull();
    expect(updated.corrections[0]?.kind).toBe("remove_extraction");
    expect(python?.explanation.toLowerCase()).not.toMatch(/you don't know/);
  });

  it("does not require evidence or a note to confirm a skill", () => {
    const updated = addCorrection(sampleStudentProfile(), {
      skillId: "numpy",
      kind: "confirm_known",
      note: "   ",
    });
    expect(updated.corrections.at(-1)?.kind).toBe("confirm_known");
  });
});
