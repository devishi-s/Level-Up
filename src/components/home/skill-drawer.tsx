"use client";

import { useState } from "react";
import { SkillInspector } from "@/components/graph/skill-inspector";
import { MilestoneControls } from "@/components/progress/milestone-controls";
import { WhyBlock } from "@/components/progress/why-block";
import { Button, Drawer } from "@/components/ui";
import type { SkillReadiness } from "@/lib/graph/readiness";
import type { EasierOption } from "@/lib/progress/easier";
import type { Explanation } from "@/lib/progress/explain";
import type { MilestoneStatus } from "@/types/models";

export function SkillDrawer({
  skill,
  explanation,
  status,
  easier,
  inPlan,
  onStatus,
  onSwap,
  onClose,
}: {
  skill: SkillReadiness;
  explanation: Explanation;
  status: MilestoneStatus;
  easier: EasierOption[];
  inPlan: boolean;
  onStatus: (status: MilestoneStatus) => void;
  onSwap: (replacementId?: string) => void;
  onClose: () => void;
}) {
  const [showEasier, setShowEasier] = useState(false);

  return (
    <Drawer label={`${skill.name} details`} onClose={onClose}>
      <SkillInspector skill={skill} />
      <WhyBlock explanation={explanation} />

      <section className="flex flex-col gap-2">
        <h3 className="text-lg font-bold">Where you are with this</h3>
        <MilestoneControls status={status} onChange={onStatus} />
      </section>

      {inPlan && status !== "demonstrated" ? (
        <section className="flex flex-col gap-3">
          <Button
            type="button"
            variant="secondary"
            className="w-fit px-4 py-2 text-sm"
            aria-expanded={showEasier}
            onClick={() => setShowEasier((current) => !current)}
          >
            This is too difficult
          </Button>
          {showEasier ? (
            easier.length > 0 ? (
              <ul className="grid gap-2">
                {easier.map((option) => (
                  <li
                    key={option.skillId}
                    className="flex flex-col gap-2 rounded-xl border border-ice bg-cream p-3"
                  >
                    <p className="font-bold">
                      {option.name}
                      <span className="font-normal text-muted">
                        {option.kind === "smaller_step" ? " · smaller step" : " · another path"}
                      </span>
                    </p>
                    <p className="text-sm">{option.reason}</p>
                    <Button
                      type="button"
                      className="w-fit px-4 py-2 text-sm"
                      onClick={() => onSwap(option.skillId)}
                    >
                      Swap it in
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-ice bg-cream p-3">
                <p className="text-sm">
                  This is already a first step on the map, so there is nothing smaller to
                  swap in. You can save it for after the break and come back to it.
                </p>
                <Button
                  type="button"
                  className="w-fit px-4 py-2 text-sm"
                  onClick={() => onSwap()}
                >
                  Save it for after the break
                </Button>
              </div>
            )
          ) : null}
        </section>
      ) : null}
    </Drawer>
  );
}
