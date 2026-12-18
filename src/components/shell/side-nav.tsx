"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/start", label: "Start", hint: "Set up both profiles" },
  { href: "/review", label: "Review", hint: "See extracted skills" },
  { href: "/compare", label: "Compare", hint: "Check the gaps" },
  { href: "/graph", label: "Graph", hint: "Ready and blocked skills" },
  { href: "/preview", label: "Preview", hint: "Later planner screens" },
];

export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-2">
      {LINKS.map((link, index) => {
        const chosen = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={chosen ? "page" : undefined}
            onClick={onNavigate}
            className={`rounded-2xl border px-3 py-3 transition ${
              chosen
                ? "border-cream bg-cream text-ink shadow-glow"
                : "border-cream/25 bg-wine text-cream hover:bg-cream/10"
            }`}
          >
            <span className="block text-xs font-bold uppercase tracking-[0.16em] opacity-80">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="mt-1 block text-base font-bold">{link.label}</span>
            <span className={`mt-1 block text-xs ${chosen ? "text-muted" : "text-cream/75"}`}>
              {link.hint}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
