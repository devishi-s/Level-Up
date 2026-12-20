"use client";

import { useMemo } from "react";
import { ComparedSkillCard } from "@/components/compare/compared-skill-card";
import { Card } from "@/components/ui";
import { compareProfiles } from "@/lib/compare/compareProfiles";
import type { ExtractedProfile, ProgressEvent, StudentProfile } from "@/types/models";

export function ComparisonBoard({
  student,
  target,
  roleId,
  progress,
}: {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId?: string;
  progress: ProgressEvent[];
}) {
  const comparison = useMemo(
    () => compareProfiles(student, target, roleId, progress),
    [student, target, roleId, progress],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card tone="wine">
        <h2 className="text-2xl font-bold">How to read this</h2>
        <p className="mt-2 text-sm text-ink">
          Each target skill is Demonstrated, Claimed, In progress, Not found, or
          Needs validation. As you mark topics Done in your plan, they update to
          Demonstrated here automatically.
        </p>
        <p className="mt-2 text-sm text-muted">Compared with {comparison.roleName}.</p>
      </Card>

      {comparison.groups.map((group) => (
        <section key={group.relevance} className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">{group.label}</h2>
          <div className="grid items-stretch gap-4 lg:grid-cols-2">
            {group.skills.map((skill) => (
              <ComparedSkillCard key={skill.skillId} skill={skill} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
