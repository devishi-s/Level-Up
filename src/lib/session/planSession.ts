import { useSyncExternalStore } from "react";
import { todayIso, type BreakPlanInput } from "@/lib/schedule/breakPlan";
import type {
  ExtractedProfile,
  ProgressEvent,
  SkillSwap,
  StudentProfile,
} from "@/types/models";

const STORAGE_KEY = "levelup.planSession.v3";

export interface PlanSession {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId: string;
  breakPlan: BreakPlanInput;
  progress: ProgressEvent[];
  swaps: SkillSwap[];
}

function parseSession(raw: string | null): PlanSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PlanSession>;
    if (
      !parsed.student ||
      !parsed.target ||
      !parsed.breakPlan ||
      typeof parsed.breakPlan.startDate !== "string" ||
      typeof parsed.breakPlan.hoursPerWeek !== "number"
    ) {
      return null;
    }
    return {
      student: parsed.student,
      target: parsed.target,
      roleId: parsed.roleId ?? "ai-ml-engineer",
      breakPlan: parsed.breakPlan,
      progress: Array.isArray(parsed.progress) ? parsed.progress : [],
      swaps: Array.isArray(parsed.swaps) ? parsed.swaps : [],
    };
  } catch {
    return null;
  }
}

// Session storage can be unavailable in private browsing, so an in-memory copy backs it up.
let memoryRaw: string | null = null;
let cached: { raw: string | null; session: PlanSession | null } | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function snapshot(): PlanSession | null {
  const raw = readRaw();
  if (!cached || cached.raw !== raw) {
    cached = { raw, session: parseSession(raw) };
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
    () => (today ? snapshot() : null),
    () => null,
  );
}
