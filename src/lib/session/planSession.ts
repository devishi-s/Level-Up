import { useSyncExternalStore } from "react";
import {
  sampleStudentProfile,
  sampleTargetProfile,
} from "@/lib/compare/compareProfiles";
import { DEFAULT_WEEKS, todayIso, type BreakPlanInput } from "@/lib/schedule/breakPlan";
import type { ExtractedProfile, StudentProfile } from "@/types/models";

const STORAGE_KEY = "levelup.planSession.v2";

export interface PlanSession {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId: string;
  breakPlan: BreakPlanInput;
  completedSkillIds: string[];
}

function defaultPlanSession(today: string): PlanSession {
  const student = sampleStudentProfile();
  return {
    student,
    target: sampleTargetProfile(),
    roleId: "ai-ml-engineer",
    breakPlan: {
      startDate: today,
      numberOfWeeks: DEFAULT_WEEKS,
      hoursPerWeek: student.availableWeeklyHours,
    },
    completedSkillIds: [],
  };
}

function parseSession(raw: string | null, today: string): PlanSession {
  const fallback = defaultPlanSession(today);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<PlanSession>;
    const breakPlan =
      parsed.breakPlan &&
      typeof parsed.breakPlan.startDate === "string" &&
      typeof parsed.breakPlan.hoursPerWeek === "number"
        ? parsed.breakPlan
        : fallback.breakPlan;
    return {
      student: parsed.student ?? fallback.student,
      target: parsed.target ?? fallback.target,
      roleId: parsed.roleId ?? fallback.roleId,
      breakPlan,
      completedSkillIds: Array.isArray(parsed.completedSkillIds)
        ? parsed.completedSkillIds
        : [],
    };
  } catch {
    return fallback;
  }
}

// Session storage can be unavailable in private browsing, so an in-memory copy backs it up.
let memoryRaw: string | null = null;
let cached: { raw: string | null; today: string; session: PlanSession } | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function snapshot(today: string): PlanSession {
  const raw = readRaw();
  if (!cached || cached.raw !== raw || cached.today !== today) {
    cached = { raw, today, session: parseSession(raw, today) };
  }
  return cached.session;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const noSubscription = () => () => {};

export function savePlanSession(session: PlanSession): void {
  const raw = JSON.stringify(session);
  memoryRaw = raw;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // The in-memory copy keeps the plan working for this visit.
  }
  listeners.forEach((listener) => listener());
}

export function useToday(): string | null {
  return useSyncExternalStore(noSubscription, todayIso, () => null);
}

export function usePlanSession(today: string | null): PlanSession | null {
  return useSyncExternalStore(
    subscribe,
    () => (today ? snapshot(today) : null),
    () => null,
  );
}
