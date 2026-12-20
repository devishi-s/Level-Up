import { useSyncExternalStore } from "react";
import { todayIso } from "@/lib/schedule/breakPlan";
import { parsePlanSessionJson, type PlanSession } from "@/lib/session/sessionShape";

export type { PlanSession } from "@/lib/session/sessionShape";

const STORAGE_KEY = "levelup.planSession.v3";
const REMOTE_SAVE_DELAY_MS = 800;

// Session storage can be unavailable in private browsing, so an in-memory copy backs it up.
let memoryRaw: string | null = null;
let cached: { raw: string | null; session: PlanSession | null } | null = null;
let hydration: "idle" | "loading" | "done" = "idle";
let pendingSave: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

function writeRaw(raw: string | null): void {
  memoryRaw = raw;
  try {
    if (raw === null) window.sessionStorage.removeItem(STORAGE_KEY);
    else window.sessionStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // The in-memory copy keeps the plan working for this visit.
  }
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function snapshot(): PlanSession | null {
  const raw = readRaw();
  if (!cached || cached.raw !== raw) {
    cached = { raw, session: parsePlanSessionJson(raw) };
  }
  return cached.session;
}

async function hydrateFromServer(): Promise<void> {
  try {
    const response = await fetch("/api/plan", { cache: "no-store" });
    if (response.ok) {
      const data = (await response.json()) as { session?: unknown };
      const raw = data.session ? JSON.stringify(data.session) : null;
      if (raw && parsePlanSessionJson(raw) && readRaw() === null) writeRaw(raw);
    }
  } catch {
    // Offline or storage not configured: keep working from this tab only.
  } finally {
    hydration = "done";
    notify();
  }
}

function startHydration(): void {
  if (hydration !== "idle") return;
  if (readRaw() !== null) {
    hydration = "done";
    return;
  }
  hydration = "loading";
  void hydrateFromServer();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  startHydration();
  return () => listeners.delete(listener);
}

function queueRemoteSave(raw: string): void {
  if (pendingSave) clearTimeout(pendingSave);
  pendingSave = setTimeout(() => {
    pendingSave = null;
    void fetch("/api/plan", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: raw,
      keepalive: true,
    }).catch(() => {
      // The plan stays in this tab; the next change retries the save.
    });
  }, REMOTE_SAVE_DELAY_MS);
}

const noSubscription = () => () => {};

export function savePlanSession(session: PlanSession): void {
  const raw = JSON.stringify(session);
  writeRaw(raw);
  hydration = "done";
  queueRemoteSave(raw);
  notify();
}

/** Deletes the plan everywhere: on the server, in this tab, and any queued save. */
export async function deletePlanData(): Promise<string | null> {
  if (pendingSave) {
    clearTimeout(pendingSave);
    pendingSave = null;
  }
  try {
    const response = await fetch("/api/plan", { method: "DELETE" });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      return data.error ?? "Could not delete your data. Please try again.";
    }
  } catch {
    return "Could not reach the server. Please try again.";
  }
  writeRaw(null);
  cached = null;
  hydration = "done";
  notify();
  return null;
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

/** False until a saved plan has been looked up on the server for a fresh tab. */
export function usePlanLoaded(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hydration === "done",
    () => false,
  );
}
