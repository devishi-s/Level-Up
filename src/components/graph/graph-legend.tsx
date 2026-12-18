import type { GraphNodeState } from "@/lib/graph/readiness";

const ITEMS: { state: GraphNodeState; label: string; className: string }[] = [
  { state: "acquired", label: "Acquired", className: "border-ink bg-ink text-cream" },
  { state: "ready", label: "Ready", className: "border-ice bg-ice text-ink" },
  { state: "blocked", label: "Blocked", className: "border-dashed border-muted bg-mist text-ink" },
  { state: "in_progress", label: "In progress", className: "border-taupe bg-taupe text-ink" },
  { state: "optional", label: "Optional", className: "border-taupe bg-cream text-ink" },
];

export function GraphLegend() {
  return (
    <ul className="flex flex-wrap gap-2">
      {ITEMS.map((item) => (
        <li
          key={item.state}
          className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${item.className}`}
        >
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export function stateClass(state: GraphNodeState): string {
  return ITEMS.find((item) => item.state === state)?.className ?? "";
}
