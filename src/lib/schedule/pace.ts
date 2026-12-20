import {
  currentWeekIndex,
  daysLeft,
  type ValidBreakPlan,
} from "@/lib/schedule/breakPlan";

export interface PaceIndicator {
  daysLeft: number;
  currentLevel: number | null;
  status: "on_track" | "lighter_week_ahead";
  message: string;
}

export function formatShortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function paceIndicator(plan: ValidBreakPlan, today: string): PaceIndicator {
  const left = daysLeft(plan, today);
  const current = currentWeekIndex(plan, today);

  if (current === null) {
    return {
      daysLeft: 0,
      currentLevel: null,
      status: "on_track",
      message: "Your break is complete. The after-the-break lane is ready whenever you are.",
    };
  }

  const next = current + 1;
  if (next < plan.numberOfWeeks && plan.hoursByWeek[next] < plan.hoursByWeek[current]) {
    const hours = plan.hoursByWeek[next];
    return {
      daysLeft: left,
      currentLevel: current + 1,
      status: "lighter_week_ahead",
      message: `A lighter week is coming up: Level ${next + 1} has ${hours} ${hours === 1 ? "hour" : "hours"}.`,
    };
  }

  return {
    daysLeft: left,
    currentLevel: current + 1,
    status: "on_track",
    message:
      today < plan.startDate
        ? `Your break starts on ${formatShortDate(plan.startDate)}. You're all set.`
        : "You're on track.",
  };
}
