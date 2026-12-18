import { ingestPastedText } from "@/lib/ingest/paste";
import {
  studentSampleText,
  targetAiEngineerSampleText,
} from "@/fixtures/sampleProfiles";
import { IngestForm } from "@/app/ingest-form";
import { Badge, ButtonLink, Card, SectionHeader } from "@/components/ui";
import type { ExtractedProfile, SkillStatus } from "@/types/models";

export default function ReviewPage() {
  const student = ingestPastedText(studentSampleText, {
    sourceReference: "fixture:student",
  });
  const target = ingestPastedText(targetAiEngineerSampleText, {
    sourceReference: "fixture:target-ai-engineer",
  });

  return (
    <main className="flex w-full flex-col gap-5">
      <SectionHeader
        kicker="Stage 2 review"
        title="Profiles become skills with evidence"
        body="Each skill keeps its source, excerpt, and whether it was demonstrated, claimed, or still in progress."
      />

      <ButtonLink href="/compare">Compare the sample profiles</ButtonLink>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <ProfileCard title="Sample student" profile={student} />
        <ProfileCard title="Sample AI-engineer target" profile={target} />
      </div>

      <IngestForm />
    </main>
  );
}

function bestEvidence(skill: ExtractedProfile["skills"][number]) {
  return (
    skill.evidence.find(
      (item) => item.applicationSignal === skill.applicationSignal,
    ) ?? skill.evidence[0]
  );
}

function ProfileCard({
  title,
  profile,
}: {
  title: string;
  profile: ExtractedProfile;
}) {
  return (
    <Card className="h-full">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{profile.skills.length} skills extracted</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {profile.skills.map((skill) => (
          <li key={skill.skillId} className="rounded-xl border border-ice bg-mist p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{skill.name}</span>
              <Badge status={skill.applicationSignal as SkillStatus} />
            </div>
            <p className="mt-2 text-sm text-ink">{bestEvidence(skill)?.excerpt}</p>
            <p className="mt-1 text-xs text-muted">
              {bestEvidence(skill)?.sourceReference} · confidence{" "}
              {bestEvidence(skill)?.confidence}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
