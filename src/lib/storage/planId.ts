import { cookies } from "next/headers";

const COOKIE_NAME = "lu_plan";
const MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isPlanId(value: string | undefined): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export async function currentPlanId(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  return isPlanId(value) ? value : null;
}

/** Reuses the visitor's plan ID, or creates one. Only call from a Route Handler. */
export async function ensurePlanId(): Promise<string> {
  const existing = await currentPlanId();
  if (existing) return existing;
  const planId = crypto.randomUUID();
  (await cookies()).set(COOKIE_NAME, planId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
  return planId;
}

export async function clearPlanId(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}
