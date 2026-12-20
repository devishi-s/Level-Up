import { daysLeft } from "@/lib/schedule/breakPlan";
import type { BreakPlan } from "@/types/models";

export interface PaceIndicator {
  daysLeft: number;
  message: string;
}

export function formatShortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function paceIndicator(plan: BreakPlan, today: string): PaceIndicator {
  const left = daysLeft(plan, today);

  if (left === 0 && today > plan.endDate) {
    return {
      daysLeft: 0,
      message: "Your break is complete. Keep going at your own pace whenever you are ready.",
    };
  }

  return {
    daysLeft: left,
    message:
      today < plan.startDate
        ? `Your break starts on ${formatShortDate(plan.startDate)}. You're all set.`
        : "Go at your own pace, one topic at a time.",
  };
}
