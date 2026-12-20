"use client";

import { useEffect } from "react";
import { SkillInspector } from "@/components/graph/skill-inspector";
import { Button } from "@/components/ui";
import type { SkillReadiness } from "@/lib/graph/readiness";

export function SkillDrawer({
  skill,
  onClose,
}: {
  skill: SkillReadiness | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!skill) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [skill, onClose]);

  if (!skill) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close skill details"
        className="absolute inset-0 bg-ink/40"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${skill.name} details`}
        className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-sky p-5 shadow-glow md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[26rem] md:rounded-none md:rounded-l-3xl"
      >
        <div className="mb-3 flex justify-end">
          <Button type="button" variant="ghost" className="px-4 py-2 text-sm" onClick={onClose}>
            Close
          </Button>
        </div>
        <SkillInspector skill={skill} />
      </aside>
    </div>
  );
}
