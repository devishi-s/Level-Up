"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ProgressDots, Tabs } from "@/components/ui";
import { roleTargetProfile } from "@/lib/compare/compareProfiles";
import {
  DEFAULT_WEEKS,
  validateBreakPlan,
  type BreakPlanInput,
} from "@/lib/schedule/breakPlan";
import { savePlanSession, useToday } from "@/lib/session/planSession";
import type { ExtractedProfile, StudentProfile } from "@/types/models";

export interface WizardRole {
  id: string;
  name: string;
}

interface InputDraft {
  tab: string;
  text: string;
  github: string;
  file: File | null;
}

const STEP_TITLES = [
  "Where are you now?",
  "Who inspires you?",
  "Your winter break",
];

const INPUT_TABS = [
  { id: "paste", label: "Paste text" },
  { id: "pdf", label: "Upload a PDF" },
  { id: "github", label: "GitHub username" },
];

async function extractDraft(draft: InputDraft): Promise<ExtractedProfile | null> {
  if (draft.tab === "github") {
    const username = draft.github.trim();
    if (!username) return null;
    const response = await fetch(
      `/api/extract/github?username=${encodeURIComponent(username)}`,
    );
    const data = (await response.json()) as ExtractedProfile & { error?: string };
    if (!response.ok || data.error) {
      throw new Error(data.error ?? "Could not read that GitHub profile.");
    }
    return data;
  }

  if (draft.tab === "pdf") {
    if (!draft.file) return null;
    const form = new FormData();
    form.set("file", draft.file);
    const response = await fetch("/api/extract/pdf", {
      method: "POST",
      body: form,
    });
    const data = (await response.json()) as ExtractedProfile & { error?: string };
    if (!response.ok || data.error) {
      throw new Error(data.error ?? "Could not read that PDF.");
    }
    return data;
  }

  const text = draft.text.trim();
  if (!text) return null;
  const response = await fetch("/api/extract/paste", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const data = (await response.json()) as ExtractedProfile & { error?: string };
  if (!response.ok || data.error) {
    throw new Error(data.error ?? "Could not read that profile text.");
  }
  return data;
}

export function StartScreen({ roles }: { roles: WizardRole[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [yours, setYours] = useState<InputDraft>({
    tab: "paste",
    text: "",
    github: "",
    file: null,
  });
  const [theirs, setTheirs] = useState<InputDraft>({
    tab: "paste",
    text: "",
    github: "",
    file: null,
  });
  const [showRoles, setShowRoles] = useState(false);
  const [roleId, setRoleId] = useState<string>(roles[0]?.id ?? "ai-ml-engineer");
  const today = useToday();
  const [chosenStartDate, setStartDate] = useState<string | null>(null);
  const startDate = chosenStartDate ?? today ?? "";
  const [weeks, setWeeks] = useState(DEFAULT_WEEKS);
  const [hours, setHours] = useState(8);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosenRole = roles.find((role) => role.id === roleId) ?? null;

  function back() {
    setError(null);
    if (step === 0) {
      router.push("/");
      return;
    }
    setStep(step - 1);
  }

function hasDraftInput(draft: InputDraft): boolean {
  if (draft.tab === "github") return draft.github.trim().length > 0;
  if (draft.tab === "pdf") return draft.file !== null;
  return draft.text.trim().length > 0;
}

  async function next() {
    setError(null);
    if (step === 0) {
      if (!hasDraftInput(yours)) {
        setError("Add your profile text, a PDF, or a public GitHub username to continue.");
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!showRoles && !hasDraftInput(theirs)) {
        setError(
          "Add their profile text, a PDF, or a public GitHub username — or pick a career role instead.",
        );
        return;
      }
      setStep(2);
      return;
    }

    const breakPlan: BreakPlanInput = {
      startDate,
      numberOfWeeks: weeks,
      hoursPerWeek: hours,
    };
    const validated = validateBreakPlan(breakPlan);
    if (!validated.ok) {
      setError(validated.errors.join(" "));
      return;
    }

    setBusy(true);
    try {
      // Sequential so a first-visit PDF upload creates one plan ID, not two.
      const extractedStudent = await extractDraft(yours);
      const extractedTarget = showRoles ? null : await extractDraft(theirs);

      if (!extractedStudent) {
        setError("Add your profile text, a PDF, or a public GitHub username first.");
        return;
      }

      if (!showRoles && !extractedTarget) {
        setError(
          "Add their profile text, a PDF, or a public GitHub username — or pick a career role instead.",
        );
        return;
      }

      const student: StudentProfile = {
        id: "student-live",
        sources: [extractedStudent.sourceType],
        education: [],
        experience: [],
        preferences: [],
        extracted: extractedStudent,
        corrections: [],
        availableWeeklyHours: hours,
      };

      const target: ExtractedProfile = showRoles
        ? roleTargetProfile(roleId)
        : extractedTarget!;

      savePlanSession({
        student,
        target,
        roleId,
        breakPlan,
        progress: [],
        swaps: [],
      });

      router.push("/start/building");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong extracting your profile.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <ProgressDots total={STEP_TITLES.length} current={step} />
        <p className="text-sm font-bold text-muted">
          Step {step + 1} of {STEP_TITLES.length}
        </p>
      </div>

      <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
        {STEP_TITLES[step]}
      </h1>

      {step === 0 ? (
        <ProfileInput
          who="your"
          hint="Paste a CV, a project list, or enter your public GitHub username."
          draft={yours}
          onChange={setYours}
        />
      ) : null}

      {step === 1 ? (
        <div className="flex flex-col gap-5">
          {showRoles ? null : (
            <ProfileInput
              who="their"
              hint="Paste the profile of someone you admire, or their public GitHub username."
              draft={theirs}
              onChange={setTheirs}
            />
          )}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="w-fit text-sm font-bold underline underline-offset-4"
              aria-expanded={showRoles}
              onClick={() => setShowRoles((current) => !current)}
            >
              {showRoles ? "Use a person's profile instead" : "Pick a career role instead"}
            </button>
            {showRoles ? (
              <div className="flex flex-wrap gap-2">
                {roles.map((role) => {
                  const selected = role.id === roleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRoleId(role.id)}
                      className={`rounded-full border px-4 py-2 text-sm font-bold ${
                        selected
                          ? "border-ink bg-ink text-cream"
                          : "border-ice bg-mist text-ink"
                      }`}
                    >
                      {role.name}
                    </button>
                  );
                })}
              </div>
            ) : null}
            {showRoles && chosenRole ? (
              <p className="text-sm text-muted">
                Heading toward {chosenRole.name}. This role becomes the profile you
                compare against.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="flex flex-col gap-7">
          <div>
            <label className="block text-lg font-bold" htmlFor="start-date">
              When does your break start?
            </label>
            <input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="lu-field mt-3 max-w-56"
            />
          </div>
          <div>
            <label className="block text-lg font-bold" htmlFor="weeks">
              How many weeks? <span className="text-wine">{weeks}</span>
            </label>
            <input
              id="weeks"
              type="range"
              min={1}
              max={8}
              value={weeks}
              onChange={(event) => setWeeks(Number(event.target.value))}
              className="mt-3 w-full accent-ink"
            />
            <div className="mt-1 flex justify-between text-xs text-muted">
              <span>1 week</span>
              <span>8 weeks</span>
            </div>
          </div>
          <div>
            <label className="block text-lg font-bold" htmlFor="hours">
              Hours per week
            </label>
            <input
              id="hours"
              type="number"
              min={1}
              max={40}
              value={hours}
              onChange={(event) => setHours(Number(event.target.value))}
              className="lu-field mt-3 max-w-40"
            />
          </div>
          <p className="text-sm text-muted">
            That is about {weeks * hours} hours in total.
          </p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-xl border border-wine bg-cream px-4 py-3 text-sm font-bold text-wine">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={back} disabled={busy}>
          Back
        </Button>
        <Button type="button" onClick={() => void next()} disabled={busy}>
          {busy
            ? "Reading profiles..."
            : step === STEP_TITLES.length - 1
              ? "Build my map"
              : "Continue"}
        </Button>
      </div>
    </main>
  );
}

function ProfileInput({
  who,
  hint,
  draft,
  onChange,
}: {
  who: string;
  hint: string;
  draft: InputDraft;
  onChange: (next: InputDraft) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted">{hint}</p>
      {draft.tab === "pdf" ? (
        <label className="lu-field flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 text-center">
          <span className="font-bold">
            {draft.file ? draft.file.name : "Choose a PDF"}
          </span>
          <input
            type="file"
            accept="application/pdf"
            aria-label={`Upload ${who} PDF`}
            className="text-sm"
            onChange={(event) =>
              onChange({ ...draft, file: event.target.files?.[0] ?? null })
            }
          />
        </label>
      ) : draft.tab === "github" ? (
        <input
          type="text"
          value={draft.github}
          onChange={(event) => onChange({ ...draft, github: event.target.value })}
          placeholder="Public GitHub username"
          aria-label={`${who} GitHub username`}
          className="lu-field text-base"
        />
      ) : (
        <textarea
          value={draft.text}
          onChange={(event) => onChange({ ...draft, text: event.target.value })}
          placeholder={`Paste ${who} profile text`}
          aria-label={`Paste ${who} profile text`}
          className="lu-field min-h-56 text-base"
        />
      )}
      <Tabs
        tabs={INPUT_TABS}
        value={draft.tab}
        onChange={(tab) => onChange({ ...draft, tab })}
      />
    </div>
  );
}
