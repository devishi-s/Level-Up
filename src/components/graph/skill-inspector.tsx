import { Card } from "@/components/ui";
import type { SkillReadiness } from "@/lib/graph/readiness";

export function SkillInspector({ skill }: { skill: SkillReadiness | null }) {
  if (!skill) {
    return (
      <Card>
        <h2 className="text-2xl font-bold">Inspect a skill</h2>
        <p className="mt-2 text-sm text-ink">
          Click a node to see its prerequisites and why each edge exists.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-2xl font-bold">{skill.name}</h2>
      <p className="mt-2 text-sm text-ink">
        State: {skill.state.replace("_", " ")}. Comparison status:{" "}
        {skill.status.replace("_", " ")}.
      </p>
      {skill.missingPrerequisites.length > 0 ? (
        <p className="mt-2 text-sm text-alert">
          Missing prerequisites: {skill.missingPrerequisites.join(", ")}.
        </p>
      ) : null}
      <ul className="mt-4 grid gap-3">
        {skill.prerequisites.length === 0 ? (
          <li className="text-sm text-ink">This skill has no prerequisites on the graph.</li>
        ) : (
          skill.prerequisites.map((prerequisite) => (
            <li
              key={`${prerequisite.skillId}-${prerequisite.rationale}`}
              className="rounded-xl border border-ice bg-mist p-3"
            >
              <p className="font-bold">
                {prerequisite.name}
                {prerequisite.optional ? " · optional" : " · required"}
                {prerequisite.alternativeGroup
                  ? ` · alternative ${prerequisite.alternativeGroup}`
                  : ""}
              </p>
              <p className="mt-1 text-sm text-ink">{prerequisite.rationale}</p>
            </li>
          ))
        )}
      </ul>
    </Card>
  );
}
