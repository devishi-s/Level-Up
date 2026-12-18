import { Badge, Card } from "@/components/ui";
import { CorrectionControls } from "@/components/compare/correction-controls";
import type { ComparedSkill } from "@/lib/compare/compareProfiles";
import type { CorrectionKind } from "@/types/models";

export function ComparedSkillCard({
  skill,
  onCorrect,
}: {
  skill: ComparedSkill;
  onCorrect: (skillId: string, kind: CorrectionKind, note: string) => void;
}) {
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
        empty="No evidence in the supplied information."
      />
      <ProvenanceBlock
        title="Target evidence"
        provenance={skill.targetProvenance}
        empty="No target excerpt was extracted for this skill."
      />

      <CorrectionControls
        skillId={skill.skillId}
        skillName={skill.name}
        canRemove={skill.studentProvenance !== null}
        onCorrect={(kind, note) => onCorrect(skill.skillId, kind, note)}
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
