import type { SkillStatus } from "@/types/models";

const labels: Record<SkillStatus, string> = {
  demonstrated: "Demonstrated",
  claimed: "Claimed",
  in_progress: "In progress",
  not_found: "Not found",
  needs_validation: "Needs validation",
};

const styles: Record<SkillStatus, string> = {
  demonstrated: "border-ink bg-ink text-cream",
  claimed: "border-taupe bg-taupe text-ink",
  in_progress: "border-ice bg-ice text-ink",
  not_found: "border-dashed border-muted bg-transparent text-ink",
  needs_validation: "border-alert bg-cream text-alert",
};

export function Badge({
  status,
  children,
}: {
  status: SkillStatus;
  children?: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${styles[status]}`}
    >
      {children ?? labels[status]}
    </span>
  );
}
