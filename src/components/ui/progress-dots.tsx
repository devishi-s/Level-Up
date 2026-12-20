export function ProgressDots({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <div
      className="flex items-center gap-2"
      role="img"
      aria-label={`Step ${current + 1} of ${total}`}
    >
      {Array.from({ length: total }, (_, index) => {
        const state =
          index === current
            ? "w-8 bg-ink"
            : index < current
              ? "w-3 bg-taupe"
              : "w-3 bg-mist";
        return (
          <span
            key={index}
            className={`h-3 rounded-full border border-ink transition-all ${state}`}
          />
        );
      })}
    </div>
  );
}
