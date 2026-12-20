"use client";

import { useEffect, useMemo, useState } from "react";
import { ComparisonBoard } from "@/components/compare/comparison-board";
import { GraphLegend } from "@/components/graph/graph-legend";
import { SkillGraph } from "@/components/graph/skill-graph";
import { SkillDrawer } from "@/components/home/skill-drawer";
import { RoadmapList } from "@/components/plan/roadmap-list";
import { StudyPace } from "@/components/plan/study-pace";
import { DeleteDataCard } from "@/components/progress/delete-data-card";
import { ProgressPanel } from "@/components/progress/progress-panel";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectDrawer } from "@/components/projects/project-drawer";
import { Button, ButtonLink, Card, Tabs } from "@/components/ui";
import { loadSkillGraph } from "@/lib/graph/loadGraph";
import { easierOptions } from "@/lib/progress/easier";
import { explainProject, explainSkill, skillPlacement } from "@/lib/progress/explain";
import {
  completeProject,
  displayStatus,
  recordProgress,
} from "@/lib/progress/milestones";
import { unlockMessage, unlockReport } from "@/lib/progress/unlocks";
import { projectById, whyThisProject } from "@/lib/projects/catalogue";
import { buildStage5Plan } from "@/lib/schedule/stage5Plan";
import {
  savePlanSession,
  usePlanLoaded,
  usePlanSession,
  useToday,
  type PlanSession,
} from "@/lib/session/planSession";
import type { MilestoneStatus } from "@/types/models";

const GRAPH = loadSkillGraph();
const SKILL_NAMES = new Map(GRAPH.skills.map((skill) => [skill.id, skill.name]));

const TABS = [
  { id: "plan", label: "Plan" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "My skills" },
  { id: "map", label: "Map" },
  { id: "progress", label: "Progress" },
];

function milestoneName(milestoneId: string): string {
  return SKILL_NAMES.get(milestoneId) ?? projectById(milestoneId)?.name ?? milestoneId;
}

function isProject(milestoneId: string): boolean {
  return projectById(milestoneId) !== undefined;
}

function UpdateCard({
  title,
  lines,
  onDismiss,
}: {
  title: string;
  lines: string[];
  onDismiss: () => void;
}) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-extrabold">{title}</h3>
        <Button type="button" variant="ghost" className="px-3 py-1 text-xs" onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
      <ul className="mt-2 grid gap-1 text-sm">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </Card>
  );
}

export function HomeScreen() {
  const today = useToday();
  const session = usePlanSession(today);
  const loaded = usePlanLoaded();
  const [tab, setTab] = useState("plan");
  const [showSetup, setShowSetup] = useState(false);
  const [unlocks, setUnlocks] = useState<string[] | null>(null);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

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

  if (!today || (!session && !loaded)) {
    return <p className="text-muted">Loading your plan…</p>;
  }

  if (!session || !result) {
    return (
      <Card>
        <h2 className="text-2xl font-extrabold">Start with your profile</h2>
        <p className="mt-2 text-sm text-muted">
          Add your public GitHub username, a PDF, or profile text to build your winter-break plan.
        </p>
        <div className="mt-4">
          <ButtonLink href="/start">Build my plan</ButtonLink>
        </div>
      </Card>
    );
  }

  function update(next: PlanSession): string[] | null {
    if (!today) return null;
    const rebuilt = buildStage5Plan({ ...next, today });
    if (!rebuilt.ok) return rebuilt.errors;
    if (result?.ok) {
      const unlocked = unlockMessage(
        unlockReport(result.plan.stage4.readiness, rebuilt.plan.stage4.readiness),
      );
      if (unlocked.length > 0) setUnlocks(unlocked);
    }
    savePlanSession(next);
    return null;
  }

  if (!result.ok) {
    return (
      <div className="flex flex-col gap-5">
        <Card>
          <h2 className="text-2xl font-extrabold">Let&apos;s fix your study pace</h2>
          <ul className="mt-2 grid gap-2 text-sm">
            {result.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Card>
        <StudyPace
          value={session.breakPlan}
          onApply={(breakPlan) => update({ ...session, breakPlan })}
        />
      </div>
    );
  }

  const plan = result.plan;
  const { roadmap, stage4, pace } = plan;
  const visibleIds = new Set(stage4.readiness.map((skill) => skill.skillId));
  const selected =
    stage4.readiness.find((skill) => skill.skillId === selectedId) ?? null;
  const selectedProject = selectedProjectId ? projectById(selectedProjectId) : undefined;
  const roadmapIds = new Set(roadmap.items.map((item) => item.skillId));
  const milestoneStatus = (milestoneId: string) =>
    displayStatus(
      session.progress,
      milestoneId,
      stage4.readiness.find((skill) => skill.skillId === milestoneId)?.status,
    );

  function setMilestone(milestoneId: string, status: MilestoneStatus) {
    if (!session) return;
    update({
      ...session,
      progress: recordProgress(session.progress, {
        milestoneId,
        status,
        timestamp: new Date().toISOString(),
      }),
    });
  }

  function finishProject(projectId: string) {
    const project = projectById(projectId);
    if (!session || !project) return;
    update({
      ...session,
      progress: completeProject(session.progress, project, new Date().toISOString()),
    });
  }

  function swap(skillId: string, replacementId?: string) {
    if (!session) return;
    update({
      ...session,
      swaps: [
        ...session.swaps.filter((item) => item.skillId !== skillId),
        { skillId, replacementId },
      ],
    });
    setSelectedId(null);
    setTab("plan");
  }

  function openMilestone(milestoneId: string) {
    if (isProject(milestoneId)) {
      setSelectedProjectId(milestoneId);
    } else if (visibleIds.has(milestoneId)) {
      setSelectedId(milestoneId);
    }
  }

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
        <p className="mt-2 text-sm">{plan.paceAdvice}</p>
        <p className="mt-1 text-sm opacity-80">{pace.message}</p>
      </Card>

      {unlocks ? (
        <UpdateCard title="What unlocked" lines={unlocks} onDismiss={() => setUnlocks(null)} />
      ) : null}

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === "plan" ? (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              Tap any topic to see why it is here and to update where you are with it.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="px-4 py-2 text-sm"
              aria-expanded={showSetup}
              onClick={() => setShowSetup((current) => !current)}
            >
              {showSetup ? "Close study pace" : "Change study pace"}
            </Button>
          </div>
          {showSetup ? (
            <StudyPace
              value={session.breakPlan}
              onApply={(breakPlan) => update({ ...session, breakPlan })}
            />
          ) : null}

          <RoadmapList
            roadmap={roadmap}
            statusOf={milestoneStatus}
            onSelect={setSelectedId}
            onSelectProject={setSelectedProjectId}
          />
        </section>
      ) : null}

      {tab === "projects" ? (
        <section className="flex flex-col gap-4">
          <Card tone="wine">
            <p className="text-xs font-bold uppercase tracking-[0.16em] opacity-80">
              Your finale
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">{roadmap.finale.name}</h2>
            <p className="mt-2 text-sm">{roadmap.finale.whatToBuild}</p>
            <Button
              type="button"
              variant="primary"
              className="mt-3 px-4 py-2 text-sm"
              onClick={() => setSelectedProjectId(roadmap.finale.id)}
            >
              See details
            </Button>
          </Card>
          <div>
            <h2 className="text-2xl font-extrabold">Projects you&apos;re ready for</h2>
            <p className="mt-1 text-sm text-muted">
              Each one turns skills into something you can show. They get a little harder
              as you go.
            </p>
          </div>
          {plan.recommendations.length === 0 ? (
            <Card>
              <p className="text-sm">
                You&apos;ve covered the projects that fit your path right now. New ones
                appear as you unlock skills.
              </p>
            </Card>
          ) : (
            <div className="grid items-stretch gap-4 md:grid-cols-2">
              {plan.recommendations.map((recommendation) => (
                <ProjectCard
                  key={recommendation.project.id}
                  project={recommendation.project}
                  why={whyThisProject(recommendation, milestoneName)}
                  onOpen={setSelectedProjectId}
                />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === "skills" ? (
        <ComparisonBoard
          student={session.student}
          target={session.target}
          roleId={session.roleId}
          progress={session.progress}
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
        <div className="flex flex-col gap-5">
          <ProgressPanel
            events={session.progress}
            plannedCount={roadmapIds.size + 1}
            nameOf={milestoneName}
            isProject={isProject}
            canOpen={(milestoneId) => isProject(milestoneId) || visibleIds.has(milestoneId)}
            onOpen={openMilestone}
          />
          <DeleteDataCard />
        </div>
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

      {selected ? (
        <SkillDrawer
          key={selected.skillId}
          skill={selected}
          explanation={explainSkill({
            skill: selected,
            roleName: stage4.roleName,
            profileEvidence: stage4.evidenceBySkill.get(selected.skillId),
            placement: skillPlacement(roadmap, selected.skillId),
            unlocks: stage4.dependencies
              .filter(
                (edge) => edge.prerequisiteSkillId === selected.skillId && !edge.optional,
              )
              .map((edge) => milestoneName(edge.dependentSkillId)),
          })}
          status={milestoneStatus(selected.skillId)}
          easier={easierOptions({
            skillId: selected.skillId,
            skills: GRAPH.skills,
            dependencies: GRAPH.dependencies,
            acquired: plan.acquiredSkillIds,
          }).filter((option) => visibleIds.has(option.skillId))}
          inPlan={roadmapIds.has(selected.skillId)}
          onStatus={(status) => setMilestone(selected.skillId, status)}
          onSwap={(replacementId) => swap(selected.skillId, replacementId)}
          onClose={() => setSelectedId(null)}
        />
      ) : null}

      {selectedProject ? (
        <ProjectDrawer
          key={selectedProject.id}
          project={selectedProject}
          explanation={explainProject({
            project: selectedProject,
            nameOf: milestoneName,
            acquired: plan.acquiredSkillIds,
            dependencies: GRAPH.dependencies,
            roleName: stage4.roleName,
            roleSkillIds: stage4.roleSkillIds,
            isFinale: roadmap.finale.id === selectedProject.id,
          })}
          nameOf={milestoneName}
          completed={milestoneStatus(selectedProject.id) === "demonstrated"}
          onComplete={() => finishProject(selectedProject.id)}
          onClose={() => setSelectedProjectId(null)}
        />
      ) : null}
    </div>
  );
}
