"use client";

import { useState } from "react";
import { SideNav } from "@/components/shell/side-nav";

export function SidePanel() {
  const [open, setOpen] = useState(true);

  return (
    <div
      className={`lu-panel-slide shrink-0 transition-[width] duration-300 ease-out ${
        open ? "w-full md:w-60" : "w-full md:w-28"
      }`}
    >
      {open ? (
        <aside
          id="side-panel"
          className="rounded-2xl border border-wine bg-wine p-4 text-cream md:sticky md:top-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-cream/75">
                Winter map
              </p>
              <p className="mt-1 font-display text-xl font-bold">Navigate</p>
            </div>
            <button
              type="button"
              className="rounded-full border border-cream/40 px-3 py-1 text-xs font-bold text-cream"
              aria-expanded={true}
              aria-controls="side-panel"
              onClick={() => setOpen(false)}
            >
              Hide
            </button>
          </div>
          <div className="mt-4">
            <SideNav />
          </div>
        </aside>
      ) : (
        <button
          type="button"
          className="rounded-full border border-wine bg-wine px-4 py-2 text-sm font-bold text-cream shadow-glow"
          aria-expanded={false}
          aria-controls="side-panel"
          onClick={() => setOpen(true)}
        >
          Menu
        </button>
      )}
    </div>
  );
}
