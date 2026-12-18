import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  tone = "cream",
}: {
  children: ReactNode;
  className?: string;
  tone?: "cream" | "wine";
}) {
  const toneClass =
    tone === "wine"
      ? "lu-card-wine border-wine bg-wine text-cream"
      : "border-ice bg-cream text-ink";

  return (
    <section className={`rounded-2xl border p-5 ${toneClass} ${className}`}>
      {children}
    </section>
  );
}
