"use client";

import { useEffect, useMemo, useState } from "react";
import { ComparisonBoard } from "@/components/compare/comparison-board";
import { GraphLegend } from "@/components/graph/graph-legend";
import { SkillGraph } from "@/components/graph/skill-graph";
import { SkillDrawer } from "@/components/home/skill-drawer";
import { AfterBreakLane } from "@/components/plan/after-break-lane";
import { BreakSetup } from "@/components/plan/break-setup";
import { LevelCard } from "@/components/plan/level-card";
import { ThisWeekCard } from "@/components/plan/this-week-card";
import { Button, Card, ProgressBar, Tabs } from "@/components/ui";
import { summarizeChanges } from "@/lib/schedule/recalculate";
import { buildStage5Plan, snapshotOf } from "@/lib/schedule/stage5Plan";
import {
  savePlanSession,
  usePlanSession,
  useToday,
  type PlanSession,
} from "@/lib/session/planSession";

const TABS = [
  { id: "plan", label: "Plan" },
  { id: "skills", label: "My skills" },
  { id: "map", label: "Map" },
  { id: "progress", label: "Progress" },
];

export function HomeScreen() {
  const today = useToday();
  const session = usePlanSession(today);
  const [tab, setTab] = useState("plan");
  const [showSetup, setShowSetup] = useState(false);
  const [summary, setSummary] = useState<string[] | null>(null);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!mapFullscreen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMapFullscreen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mapFullscreen]);

  const result = useMemo(
    () => (session && today ? buildStage5Plan({ ...session, today }) : null),
    [session, today],
  );

  if (!session || !today || !result) {
    return <p className="text-muted">Loading your plan…</p>;
  }

  function update(next: PlanSession, fallbackCause?: string): string[] | null {
    if (!today) return null;
    const rebuilt = buildStage5Plan({ ...next, today });
    if (!rebuilt.ok) return rebuilt.errors;
    if (result?.ok) {
      setSummary(
        summarizeChanges(snapshotOf(result.plan), snapshotOf(rebuilt.plan), fallbackCause),
      );
    }
    savePlanSession(next);
    return null;
  }

  if (!result.ok) {
    return (
      <div className="flex flex-col gap-5">
        <Card>
          <h2 className="text-2xl font-extrabold">Let&apos;s fix your break setup</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {result.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Card>
        <BreakSetup
          value={session.breakPlan}
          onApply={(breakPlan) => update({ ...session, breakPlan })}
        />
      </div>
    );
  }

  const plan = result.plan;
  const { schedule, stage4, pace } = plan;
  const currentLevel =
    pace.currentLevel === null ? null : schedule.levels[pace.currentLevel - 1] ?? null;
  const selected =
    stage4.readiness.find((skill) => skill.skillId === selectedId) ?? null;
  const roleSkills = stage4.readiness.filter((skill) => skill.requiredForTarget);
  const have = roleSkills.filter((skill) => skill.state === "acquired").length;
  const nameOf = (skillId: string) =>
    stage4.readiness.find((skill) => skill.skillId === skillId)?.name ?? skillId;

  const markDone = (skillId: string) =>
    update({
      ...session,
      completedSkillIds: [...session.completedSkillIds, skillId],
    });
  const reopen = (skillId: string) =>
    update({
      ...session,
      completedSkillIds: session.completedSkillIds.filter((id) => id !== skillId),
    });

  return (
    <div className="flex flex-col gap-5">
      <Card tone="wine">
        <p className="text-xs font-bold uppercase tracking-[0.18em] opacity-80">
          Your winter break
        </p>
        <p className="mt-2 text-5xl font-extrabold">{pace.daysLeft}</p>
        <p className="mt-1 text-lg font-bold">
          {pace.daysLeft === 1 ? "day" : "days"} left in your break
        </p>
        <p className="mt-2 text-sm">{pace.message}</p>
        <p className="mt-1 text-sm opacity-80">
          {plan.totalCapacity} hours across {plan.breakPlan.numberOfWeeks}{" "}
          {plan.breakPlan.numberOfWeeks === 1 ? "Level" : "Levels"}
        </p>
      </Card>

      <ThisWeekCard level={currentLevel} />

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === "plan" ? (
        <section className="flex flex-col gap-4">
          {summary ? (
            <Card>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-xl font-extrabold">What moved and why</h3>
                <Button
                  type="button"
                  variant="ghost"
                  className="px-3 py-1 text-xs"
                  onClick={() => setSummary(null)}
                >
                  Dismiss
                </Button>
              </div>
              <ul className="mt-2 grid gap-1 text-sm">
                {summary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </Card>
          ) : null}

          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              className="px-4 py-2 text-sm"
              aria-expanded={showSetup}
              onClick={() => setShowSetup((current) => !current)}
            >
              {showSetup ? "Close break setup" : "Adjust break setup"}
            </Button>
          </div>
          {showSetup ? (
            <BreakSetup
              value={session.breakPlan}
              onApply={(breakPlan) => update({ ...session, breakPlan })}
            />
          ) : null}

          <div className="grid items-stretch gap-4 md:grid-cols-2">
            {schedule.levels.map((level) => (
              <LevelCard
                key={level.levelNumber}
                level={level}
                finale={schedule.finale}
                onSelect={setSelectedId}
                onDone={markDone}
              />
            ))}
          </div>

          <AfterBreakLane items={schedule.afterBreak} onSelect={setSelectedId} />
        </section>
      ) : null}

      {tab === "skills" ? (
        <ComparisonBoard
          student={session.student}
          target={session.target}
          roleId={session.roleId}
          onStudentChange={(student) => {
            update({ ...session, student }, "your skills were updated");
          }}
        />
      ) : null}

      {tab === "map" ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">Skill map</h2>
            <Button
              type="button"
              variant="secondary"
              className="px-4 py-2 text-sm"
              onClick={() => setMapFullscreen(true)}
            >
              Full screen
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-4">
            <p className="text-sm text-muted">
              Click a skill to see why it is required.
            </p>
            <GraphLegend />
            <SkillGraph
              readiness={stage4.readiness}
              dependencies={stage4.dependencies}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
        </Card>
      ) : null}

      {tab === "progress" ? (
        <Card>
          <h2 className="text-2xl font-extrabold">Your progress</h2>
          <p className="mt-2 text-sm">
            You already have {have} of the {roleSkills.length} skills for{" "}
            {stage4.roleName}.
          </p>
          <div className="mt-4">
            <ProgressBar
              completed={have}
              total={roleSkills.length}
              label="Skills you already have"
            />
          </div>
          <h3 className="mt-6 text-lg font-extrabold">Finished this break</h3>
          {session.completedSkillIds.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              Mark a task as done in your Levels and it shows up here.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2">
              {session.completedSkillIds.map((skillId) => (
                <li
                  key={skillId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-ice bg-mist px-3 py-2"
                >
                  <span className="font-bold">{nameOf(skillId)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    className="px-3 py-1 text-xs"
                    onClick={() => reopen(skillId)}
                  >
                    Not done yet
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {mapFullscreen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Skill map full screen"
          className="fixed inset-0 z-40 flex flex-col gap-3 bg-sky p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="text-xl font-extrabold">Skill map</h2>
              <GraphLegend />
            </div>
            <Button
              type="button"
              variant="secondary"
              className="px-4 py-2 text-sm"
              onClick={() => setMapFullscreen(false)}
            >
              Exit full screen
            </Button>
          </div>
          <div className="min-h-0 flex-1">
            <SkillGraph
              readiness={stage4.readiness}
              dependencies={stage4.dependencies}
              selectedId={selectedId}
              onSelect={setSelectedId}
              className="h-full"
            />
          </div>
        </div>
      ) : null}

      <SkillDrawer skill={selected} onClose={() => setSelectedId(null)} />
    </div>
  );
}
