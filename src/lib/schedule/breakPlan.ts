import type { BreakPlan } from "@/types/models";

export const MIN_WEEKS = 1;
export const MAX_WEEKS = 8;
export const DEFAULT_WEEKS = 4;
export const MIN_HOURS_PER_WEEK = 1;
export const MAX_HOURS_PER_WEEK = 40;

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface BreakPlanInput {
  startDate: string;
  endDate?: string;
  numberOfWeeks?: number;
  hoursPerWeek: number;
}

export type BreakPlanResult =
  | { ok: true; plan: BreakPlan }
  | { ok: false; errors: string[] };

export function parseIsoDate(value: string | undefined): Date | null {
  if (!value || !ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return formatIsoDate(date) === value ? date : null;
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  if (!date) throw new Error(`Invalid date: ${iso}`);
  return formatIsoDate(new Date(date.getTime() + days * DAY_MS));
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = parseIsoDate(fromIso);
  const to = parseIsoDate(toIso);
  if (!from || !to) throw new Error("Invalid date range.");
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function validateBreakPlan(input: BreakPlanInput): BreakPlanResult {
  const errors: string[] = [];
  const start = parseIsoDate(input.startDate);
  if (!start) {
    errors.push("Pick a valid start date.");
  }

  const hours = input.hoursPerWeek;
  if (
    !Number.isFinite(hours) ||
    hours < MIN_HOURS_PER_WEEK ||
    hours > MAX_HOURS_PER_WEEK
  ) {
    errors.push(
      `Hours per week should be between ${MIN_HOURS_PER_WEEK} and ${MAX_HOURS_PER_WEEK}.`,
    );
  }

  let numberOfWeeks = 0;
  let endDate = "";

  if (input.endDate) {
    if (!parseIsoDate(input.endDate)) {
      errors.push("Pick a valid end date.");
    } else if (start) {
      const span = daysBetween(input.startDate, input.endDate) + 1;
      if (span < 1) {
        errors.push("The end date needs to be on or after the start date.");
      } else {
        numberOfWeeks = Math.ceil(span / 7);
        endDate = input.endDate;
        if (numberOfWeeks > MAX_WEEKS) {
          errors.push(`A break can be up to ${MAX_WEEKS} weeks long.`);
        }
      }
    }
  } else {
    numberOfWeeks = input.numberOfWeeks ?? DEFAULT_WEEKS;
    if (
      !Number.isInteger(numberOfWeeks) ||
      numberOfWeeks < MIN_WEEKS ||
      numberOfWeeks > MAX_WEEKS
    ) {
      errors.push(`Choose between ${MIN_WEEKS} and ${MAX_WEEKS} weeks.`);
    } else if (start) {
      endDate = addDays(input.startDate, numberOfWeeks * 7 - 1);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    plan: { startDate: input.startDate, endDate, numberOfWeeks, hoursPerWeek: hours },
  };
}

export function daysLeft(plan: BreakPlan, today: string): number {
  if (today < plan.startDate) {
    return daysBetween(plan.startDate, plan.endDate) + 1;
  }
  if (today > plan.endDate) {
    return 0;
  }
  return daysBetween(today, plan.endDate) + 1;
}
