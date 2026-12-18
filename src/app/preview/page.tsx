import { LaterScreenPlaceholders } from "@/components/placeholders/later-screens";
import { SectionHeader } from "@/components/ui";

export default function PreviewPage() {
  return (
    <main className="flex w-full flex-col gap-5">
      <SectionHeader
        kicker="Coming screens"
        title="A peek at Levels, next steps, and the skill graph"
        body="These are visual placeholders only. The real planner arrives in later stages."
      />
      <LaterScreenPlaceholders />
    </main>
  );
}
