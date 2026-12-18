import { ComparisonBoard } from "@/components/compare/comparison-board";
import { SectionHeader } from "@/components/ui";
import {
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";

export default function ComparePage() {
  return (
    <main className="flex w-full flex-col gap-5">
      <SectionHeader
        kicker="Stage 3 comparison"
        title="Where the sample student stands against the target"
        body="Target skills are grouped as foundational, commonly useful, and specialised. Each one keeps its source and excerpt, and you can correct a status."
      />
      <ComparisonBoard
        initialStudent={sampleStudentProfile()}
        target={sampleTargetProfile()}
      />
    </main>
  );
}
