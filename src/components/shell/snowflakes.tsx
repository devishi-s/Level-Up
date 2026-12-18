const FLAKES = [
  { left: "6%", delay: "0s", duration: "11s", size: "1rem" },
  { left: "18%", delay: "2s", duration: "14s", size: "0.8rem" },
  { left: "31%", delay: "1s", duration: "12s", size: "1.2rem" },
  { left: "47%", delay: "3s", duration: "15s", size: "0.9rem" },
  { left: "62%", delay: "0.5s", duration: "13s", size: "1.1rem" },
  { left: "74%", delay: "2.4s", duration: "16s", size: "0.75rem" },
  { left: "88%", delay: "1.6s", duration: "12.5s", size: "1rem" },
];

export function Snowflakes() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {FLAKES.map((flake) => (
        <span
          key={flake.left}
          className="lu-snowflake"
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            fontSize: flake.size,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
