"use client";

import { useMemo, useState } from "react";
import { ComparedSkillCard } from "@/components/compare/compared-skill-card";
import { Card } from "@/components/ui";
import { compareProfiles } from "@/lib/compare/compareProfiles";
import { addCorrection } from "@/lib/compare/corrections";
import type { ExtractedProfile, StudentProfile } from "@/types/models";

export function ComparisonBoard({
  initialStudent,
  target,
}: {
  initialStudent: StudentProfile;
  target: ExtractedProfile;
}) {
  const [student, setStudent] = useState(initialStudent);
  const comparison = useMemo(
    () => compareProfiles(student, target),
    [student, target],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card tone="wine">
        <h2 className="text-2xl font-bold">How to read this</h2>
        <p className="mt-2 text-sm text-ink">
          Each target skill is Demonstrated, Claimed, In progress, Not found, or
          Needs validation. Not found means there is no evidence in the supplied
          information. It does not mean you cannot do this.
        </p>
        <p className="mt-2 text-sm text-muted">
          Compared with {comparison.roleName}. Corrections stay on this student
          profile: {student.corrections.length} saved.
        </p>
      </Card>

      {comparison.groups.map((group) => (
        <section key={group.relevance} className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">{group.label}</h2>
          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            {group.skills.map((skill) => (
              <ComparedSkillCard
                key={skill.skillId}
                skill={skill}
                onCorrect={(skillId, kind, note) => {
                  setStudent((current) =>
                    addCorrection(current, { skillId, kind, note }),
                  );
                }}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
