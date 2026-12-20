"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function SplashScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "done">("show");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fadeTimer = setTimeout(() => setPhase("fade"), reduced ? 0 : 1000);
    const doneTimer = setTimeout(() => setPhase("done"), reduced ? 0 : 1550);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden={phase === "fade"}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-wine transition-opacity duration-500 ease-out ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <Image
        src="/logo.png"
        alt="Level Up"
        width={874}
        height={874}
        priority
        className="h-auto w-64 max-w-[70vw] rounded-2xl object-contain sm:w-80"
      />
    </div>
  );
}
