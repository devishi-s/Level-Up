"use client";

import { useMemo, useState } from "react";
import { GraphLegend } from "@/components/graph/graph-legend";
import { NextStepPanel } from "@/components/graph/next-step-panel";
import { SkillGraph } from "@/components/graph/skill-graph";
import { SkillInspector } from "@/components/graph/skill-inspector";
import { Card } from "@/components/ui";
import { buildStage4Plan } from "@/lib/scoring/stage4Plan";

export function GraphScreen() {
  const [hoursPerWeek, setHoursPerWeek] = useState(8);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const plan = useMemo(
    () => buildStage4Plan({ hoursPerWeek }),
    [hoursPerWeek],
  );
  const selected =
    plan.readiness.find((skill) => skill.skillId === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <NextStepPanel next={plan.nextActions[0]} ranked={plan.nextActions} />

      <Card>
        <label className="block font-bold" htmlFor="hours-per-week">
          Available hours per week
        </label>
        <input
          id="hours-per-week"
          type="number"
          min={1}
          max={40}
          value={hoursPerWeek}
          onChange={(event) =>
            setHoursPerWeek(Math.max(1, Number(event.target.value) || 1))
          }
          className="lu-field mt-2 max-w-xs"
        />
        <p className="mt-2 text-sm text-muted">
          Scoring uses this weekly time until the Stage 5 scheduler arrives.
        </p>
      </Card>

      <Card>
        <h2 className="text-2xl font-bold">Skill graph</h2>
        <p className="mt-2 text-sm text-ink">
          Nodes run left to right. Solid edges are required. Dashed edges are optional.
        </p>
        <div className="mt-4">
          <GraphLegend />
        </div>
        <div className="mt-4 grid items-start gap-4">
          <SkillGraph
            readiness={plan.readiness}
            dependencies={plan.dependencies}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <SkillInspector skill={selected} />
        </div>
      </Card>
    </div>
  );
}
