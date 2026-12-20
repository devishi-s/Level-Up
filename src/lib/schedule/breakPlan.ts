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
  hoursByWeek?: (number | null)[];
}

export interface ValidBreakPlan extends BreakPlan {
  hoursByWeek: number[];
}

export type BreakPlanResult =
  | { ok: true; plan: ValidBreakPlan }
  | { ok: false; errors: string[] };

export interface WeekSlot {
  levelNumber: number;
  weekStart: string;
  weekEnd: string;
  hoursCapacity: number;
}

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
  let lastWeekDays = 7;

  if (input.endDate) {
    if (!parseIsoDate(input.endDate)) {
      errors.push("Pick a valid end date.");
    } else if (start) {
      const span = daysBetween(input.startDate, input.endDate) + 1;
      if (span < 1) {
        errors.push("The end date needs to be on or after the start date.");
      } else {
        numberOfWeeks = Math.ceil(span / 7);
        lastWeekDays = span - (numberOfWeeks - 1) * 7;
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

  const overrides = input.hoursByWeek ?? [];
  if (overrides.length > numberOfWeeks) {
    errors.push("There are more week overrides than weeks in your break.");
  }

  const hoursByWeek: number[] = [];
  for (let index = 0; index < numberOfWeeks; index += 1) {
    const isLast = index === numberOfWeeks - 1;
    const usual = isLast && lastWeekDays < 7
      ? Math.max(1, Math.round((hours * lastWeekDays) / 7))
      : hours;
    const override = overrides[index];
    if (override === null || override === undefined) {
      hoursByWeek.push(usual);
      continue;
    }
    if (!Number.isFinite(override) || override < 0 || override > hours) {
      errors.push(
        `Week ${index + 1} can be lighter than your usual ${hours} hours, between 0 and ${hours}.`,
      );
      continue;
    }
    hoursByWeek.push(Math.min(override, usual));
  }

  if (errors.length === 0 && hoursByWeek[numberOfWeeks - 1] < 1) {
    errors.push("Keep at least 1 hour in your last week for your finale project.");
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    plan: {
      startDate: input.startDate,
      endDate,
      numberOfWeeks,
      hoursPerWeek: hours,
      hoursByWeek,
    },
  };
}

export function weekSlots(plan: ValidBreakPlan): WeekSlot[] {
  return plan.hoursByWeek.map((hoursCapacity, index) => {
    const weekStart = addDays(plan.startDate, index * 7);
    const naturalEnd = addDays(plan.startDate, index * 7 + 6);
    const weekEnd = naturalEnd > plan.endDate ? plan.endDate : naturalEnd;
    return { levelNumber: index + 1, weekStart, weekEnd, hoursCapacity };
  });
}

export function totalCapacity(plan: ValidBreakPlan): number {
  return plan.hoursByWeek.reduce((sum, hours) => sum + hours, 0);
}

export function daysLeft(plan: ValidBreakPlan, today: string): number {
  if (today < plan.startDate) {
    return daysBetween(plan.startDate, plan.endDate) + 1;
  }
  if (today > plan.endDate) {
    return 0;
  }
  return daysBetween(today, plan.endDate) + 1;
}

export function currentWeekIndex(plan: ValidBreakPlan, today: string): number | null {
  if (today > plan.endDate) return null;
  if (today < plan.startDate) return 0;
  return Math.min(
    plan.numberOfWeeks - 1,
    Math.floor(daysBetween(plan.startDate, today) / 7),
  );
}
