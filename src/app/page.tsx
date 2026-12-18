import { ingestPastedText } from "@/lib/ingest/paste";
import {
  studentSampleText,
  targetAiEngineerSampleText,
} from "@/fixtures/sampleProfiles";
import { IngestForm } from "@/app/ingest-form";
import type { ExtractedProfile } from "@/types/models";

export default function Home() {
  const student = ingestPastedText(studentSampleText, {
    sourceReference: "fixture:student",
  });
  const target = ingestPastedText(targetAiEngineerSampleText, {
    sourceReference: "fixture:target-ai-engineer",
  });

  return (
    <div className="min-h-full bg-[#eef4f8] text-[#1d3344]">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-10">
        <header className="rounded-3xl border border-[#c9d9e6] bg-white/80 p-6 shadow-sm">
          <p className="text-sm tracking-wide text-[#4d7390]">
            Level-Up · Stage 2 ingestion
          </p>
          <h1 className="mt-2 text-3xl font-semibold">
            Profiles become skills with evidence
          </h1>
          <p className="mt-3 max-w-2xl text-[#3d5a6e]">
            Rule-based extraction reads pasted text, PDFs, manual entry, and
            public GitHub data. Each skill keeps its source, excerpt, and whether
            it was demonstrated, claimed, or in progress.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <ProfileCard title="Sample student" profile={student} />
          <ProfileCard title="Sample AI-engineer target" profile={target} />
        </div>

        <IngestForm />
      </main>
    </div>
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
    <section className="rounded-3xl border border-[#c9d9e6] bg-white p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-[#4d7390]">
        {profile.skills.length} skills extracted
      </p>
      <ul className="mt-4 grid gap-2">
        {profile.skills.map((skill) => (
          <li key={skill.skillId} className="rounded-xl bg-[#f4f8fb] px-3 py-2 text-sm">
            <div className="font-medium">
              {skill.name} · {skill.applicationSignal.replace("_", " ")}
            </div>
            <div className="text-[#3d5a6e]">{bestEvidence(skill)?.excerpt}</div>
            <div className="text-xs text-[#4d7390]">
              {bestEvidence(skill)?.sourceReference} · confidence{" "}
              {bestEvidence(skill)?.confidence}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
