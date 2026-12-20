import type { Explanation } from "@/lib/progress/explain";

export function WhyBlock({ explanation }: { explanation: Explanation }) {
  return (
    <details className="rounded-xl border border-ice bg-mist p-3">
      <summary className="cursor-pointer font-bold">Why am I seeing this?</summary>
      <ul className="mt-2 grid gap-1 text-sm">
        {explanation.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
}
