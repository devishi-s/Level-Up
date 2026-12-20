import { Card } from "@/components/ui";
import type { AfterBreakItem } from "@/lib/schedule/scheduler";

export function AfterBreakLane({
  items,
  onSelect,
}: {
  items: AfterBreakItem[];
  onSelect: (skillId: string) => void;
}) {
  return (
    <Card>
      <h3 className="text-xl font-extrabold">After the break</h3>
      <p className="mt-1 text-sm text-muted">
        Good next steps for when your break ends.
      </p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm">Everything relevant fits inside your break.</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {items.map((item) => (
            <li key={item.skillId}>
              <button
                type="button"
                onClick={() => onSelect(item.skillId)}
                className="w-full rounded-xl border border-ice bg-mist px-3 py-2 text-left"
              >
                <span className="font-bold">{item.name}</span>
                {item.effortHours ? (
                  <span className="text-sm text-muted"> · {item.effortHours} h</span>
                ) : null}
                <span className="mt-1 block text-sm">{item.reason}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
