export function ProgressBar({
  completed,
  total,
  label = "Your milestones",
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const safeTotal = Math.max(total, 1);
  const width = Math.min(100, Math.round((completed / safeTotal) * 100));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm text-muted">
        <span>{label}</span>
        <span>
          {completed} of {total} done
        </span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full border border-ice bg-mist"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={completed}
        aria-label={label}
      >
        <div className="h-full bg-taupe" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
