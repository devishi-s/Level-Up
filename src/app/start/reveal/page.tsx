"use client";

import { useMemo } from "react";
import { ButtonLink, Card, SectionHeader } from "@/components/ui";
import { compareProfiles } from "@/lib/compare/compareProfiles";
import { buildStage4Plan } from "@/lib/scoring/stage4Plan";
import { usePlanLoaded, usePlanSession, useToday } from "@/lib/session/planSession";

const STATE_LINE: Record<string, string> = {
  ready: "You can start this now.",
  in_progress: "You have already started this.",
  optional: "Optional, and still a helpful step.",
  blocked: "Learn one thing first, then start.",
  acquired: "Already yours.",
};

export default function RevealPage() {
  const today = useToday();
  const session = usePlanSession(today);
  const loaded = usePlanLoaded();

  const computed = useMemo(() => {
    if (!session) return null;
    return {
      comparison: compareProfiles(session.student, session.target, session.roleId),
      plan: buildStage4Plan({
        student: session.student,
        target: session.target,
        hoursPerWeek: session.breakPlan.hoursPerWeek,
        roleId: session.roleId,
      }),
    };
  }, [session]);

  if (!today || (!session && !loaded)) {
    return <p className="text-muted">Loading your starting point…</p>;
  }

  if (!computed) {
    return (
      <Card>
        <h2 className="text-2xl font-extrabold">Start with your profile</h2>
        <p className="mt-2 text-sm text-muted">
          Add your public GitHub username, a PDF, or profile text to see your starting point.
        </p>
        <div className="mt-4">
          <ButtonLink href="/start">Go to start</ButtonLink>
        </div>
      </Card>
    );
  }

  const { comparison, plan } = computed;
  const have = comparison.skills.filter((skill) => skill.status === "demonstrated");
  const started = comparison.skills.filter((skill) => skill.status === "in_progress");
  const next = plan.nextActions[0];

  return (
    <main className="flex flex-col gap-6">
      <SectionHeader
        kicker="Your starting point"
        title="Here is where you start."
        body="Your strengths, your direction, and the first step to take."
      />

      <div className="grid items-stretch gap-4 md:grid-cols-3">
        <Card className="h-full">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Strengths
          </p>
          <h2 className="mt-1 text-xl font-extrabold">What you already have</h2>
          {have.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {have.map((skill) => (
                <li
                  key={skill.skillId}
                  className="rounded-full border border-ink bg-ink px-3 py-1 text-sm font-bold text-cream"
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm">Your first shown skill will appear here.</p>
          )}
          {started.length > 0 ? (
            <p className="mt-4 text-sm">
              Already in motion: {started.map((skill) => skill.name).join(", ")}.
            </p>
          ) : null}
        </Card>

        <Card className="h-full">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            Direction
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Where you&apos;re headed</h2>
          <p className="mt-4 text-lg font-bold">{comparison.roleName}</p>
          <p className="mt-2 text-sm">
            {comparison.skills.length} skills shape this role, from the basics to
            specialised tools.
          </p>
          <p className="mt-2 text-sm">
            Your plan turns them into one level at a time.
          </p>
        </Card>

        <Card tone="wine" className="h-full">
          <p className="text-xs font-bold uppercase tracking-[0.16em] opacity-80">
            Next
          </p>
          <h2 className="mt-1 text-xl font-extrabold">Your first step</h2>
          {next ? (
            <>
              <p className="mt-4 text-2xl font-extrabold">{next.name}</p>
              <p className="mt-2 text-sm">
                {STATE_LINE[next.state] ?? "A good place to begin."}
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm">Your first step appears here.</p>
          )}
        </Card>
      </div>

      <div>
        <ButtonLink href="/home">Open my plan</ButtonLink>
      </div>
    </main>
  );
}
