import { Badge, Card } from "@/components/ui";
import type { ComparedSkill } from "@/lib/compare/compareProfiles";

export function ComparedSkillCard({ skill }: { skill: ComparedSkill }) {
  const emptyEvidence =
    skill.status === "demonstrated"
      ? "Marked done in your plan."
      : skill.status === "in_progress"
        ? "In progress in your plan."
        : "No evidence in the supplied information.";

  return (
    <Card className="h-full">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xl font-bold">{skill.name}</h3>
        <Badge status={skill.status} />
      </div>
      <p className="mt-2 text-sm text-ink">{skill.explanation}</p>

      <ProvenanceBlock
        title="Your evidence"
        provenance={skill.studentProvenance}
        empty={emptyEvidence}
      />
      <ProvenanceBlock
        title="Target evidence"
        provenance={skill.targetProvenance}
        empty="No target excerpt was extracted for this skill."
      />
    </Card>
  );
}

function ProvenanceBlock({
  title,
  provenance,
  empty,
}: {
  title: string;
  provenance: ComparedSkill["studentProvenance"];
  empty: string;
}) {
  return (
    <div className="mt-3">
      <p className="text-sm font-bold text-muted">{title}</p>
      {provenance ? (
        <>
          <p className="mt-1 text-sm text-ink">{provenance.excerpt}</p>
          <p className="mt-1 text-xs text-muted">{provenance.sourceReference}</p>
        </>
      ) : (
        <p className="mt-1 text-sm text-ink">{empty}</p>
      )}
    </div>
  );
}
