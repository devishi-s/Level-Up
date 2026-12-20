import { Card } from "@/components/ui";
import type { SkillReadiness } from "@/lib/graph/readiness";

const STATE_LABEL: Record<SkillReadiness["state"], string> = {
  acquired: "Done",
  ready: "Ready to start",
  blocked: "Learn something first",
  in_progress: "In progress",
  optional: "Optional",
};

export function SkillInspector({ skill }: { skill: SkillReadiness | null }) {
  if (!skill) {
    return (
      <Card>
        <h2 className="text-2xl font-bold">Pick a skill</h2>
        <p className="mt-2 text-sm text-ink">
          Select one to see what to learn first and why.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-2xl font-bold">{skill.name}</h2>
      <p className="mt-2 text-sm text-ink">Status: {STATE_LABEL[skill.state]}.</p>

      <h3 className="mt-5 text-lg font-bold">Learn first</h3>
      <ul className="mt-3 grid gap-3">
        {skill.prerequisites.length === 0 ? (
          <li className="text-sm text-ink">Nothing to learn first.</li>
        ) : (
          skill.prerequisites.map((prerequisite) => (
            <li
              key={`${prerequisite.skillId}-${prerequisite.rationale}`}
              className="rounded-xl border border-ice bg-mist p-3"
            >
              <p className="font-bold">
                {prerequisite.name}
                <span className="font-normal text-muted">
                  {prerequisite.optional ? " · helpful, not required" : " · needed"}
                  {prerequisite.alternativeGroup ? " · pick one of the options" : ""}
                  {prerequisite.met ? " · done" : ""}
                </span>
              </p>
              <p className="mt-1 text-sm text-ink">Why: {prerequisite.rationale}</p>
            </li>
          ))
        )}
      </ul>
    </Card>
  );
}
