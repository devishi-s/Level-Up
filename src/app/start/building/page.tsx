"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// A short pause between the wizard and the reveal. The plan itself is built on the reveal and home screens.
const STATUS_LINES = [
  "Reading your profile",
  "Finding what you already have",
  "Lining up where you're headed",
  "Picking your first step",
  "Fitting it into your break",
];
const STEP_MS = 900;

export default function BuildingPage() {
  const router = useRouter();
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (done < STATUS_LINES.length) {
      const timer = setTimeout(() => setDone(done + 1), STEP_MS);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => router.push("/start/reveal"), 600);
    return () => clearTimeout(timer);
  }, [done, router]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-6 text-center">
      <div
        aria-hidden
        className="h-16 w-16 animate-pulse rounded-full border border-ice bg-frost shadow-glow"
      />
      <h1 className="text-3xl font-bold">Building your winter map</h1>
      <p className="text-muted">A good plan is worth a few seconds.</p>
      <ol className="grid w-full gap-3 text-left" aria-live="polite">
        {STATUS_LINES.map((line, index) => {
          const complete = index < done;
          const current = index === done;
          const style = complete
            ? "border-ink bg-cream"
            : current
              ? "border-ice bg-mist"
              : "border-ice bg-transparent opacity-60";
          return (
            <li
              key={line}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${style}`}
            >
              <span aria-hidden className="w-5 text-center font-bold">
                {complete ? "✓" : current ? "…" : ""}
              </span>
              <span className="font-bold">{line}</span>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
