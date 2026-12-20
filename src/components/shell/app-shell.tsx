"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidePanel } from "@/components/shell/side-panel";
import { Snowflakes } from "@/components/shell/snowflakes";
import { SplashScreen } from "@/components/shell/splash-screen";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  return (
    <div className="relative min-h-full bg-sky text-ink">
      <SplashScreen />
      <Snowflakes />
      <header className="relative z-10 border-b border-wine bg-wine">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-start px-5 py-2.5 sm:px-8">
          <Link
            href="/"
            aria-label="Level Up home"
            className="inline-flex items-center transition-opacity hover:opacity-90"
          >
            <Image
              src="/logo-nav.png"
              alt="Level Up"
              width={770}
              height={184}
              priority
              className="h-7 w-auto object-contain"
            />
          </Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 py-6 md:flex-row md:items-start">
        {isLanding ? null : <SidePanel />}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
