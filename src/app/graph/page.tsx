import { GraphScreen } from "@/components/graph/graph-screen";
import { SectionHeader } from "@/components/ui";

export default function GraphPage() {
  return (
    <main className="flex w-full flex-col gap-5">
      <SectionHeader
        kicker="Stage 4 graph and scoring"
        title="What is ready, what is blocked, and what comes next"
        body="The graph uses the sample comparison. Each recommendation shows its score factors and a plain explanation."
      />
      <GraphScreen />
    </main>
  );
}
