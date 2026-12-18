import type { ReactNode } from "react";
import Link from "next/link";
import { SidePanel } from "@/components/shell/side-panel";
import { Snowflakes } from "@/components/shell/snowflakes";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-full bg-sky text-ink">
      <Snowflakes />
      <header className="relative z-10 border-b border-ice bg-frost/90">
        <div className="flex w-full items-center justify-center px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl"
          >
            Level-Up
          </Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 py-6 md:flex-row md:items-start">
        <SidePanel />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
