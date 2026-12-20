import type { BreakPlanInput } from "@/lib/schedule/breakPlan";
import type {
  ExtractedProfile,
  ProgressEvent,
  SkillSwap,
  StudentProfile,
} from "@/types/models";

export interface PlanSession {
  student: StudentProfile;
  target: ExtractedProfile;
  roleId: string;
  breakPlan: BreakPlanInput;
  progress: ProgressEvent[];
  swaps: SkillSwap[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parsePlanSession(value: unknown): PlanSession | null {
  if (!isObject(value)) return null;
  const { student, target, breakPlan, roleId, progress, swaps } = value;
  if (
    !isObject(student) ||
    !isObject(student.extracted) ||
    !isObject(target) ||
    !Array.isArray(target.skills) ||
    !isObject(breakPlan) ||
    typeof breakPlan.startDate !== "string" ||
    typeof breakPlan.hoursPerWeek !== "number"
  ) {
    return null;
  }
  return {
    student: student as unknown as StudentProfile,
    target: target as unknown as ExtractedProfile,
    roleId: typeof roleId === "string" ? roleId : "ai-ml-engineer",
    breakPlan: breakPlan as unknown as BreakPlanInput,
    progress: Array.isArray(progress) ? (progress as ProgressEvent[]) : [],
    swaps: Array.isArray(swaps) ? (swaps as SkillSwap[]) : [],
  };
}

export function parsePlanSessionJson(raw: string | null): PlanSession | null {
  if (!raw) return null;
  try {
    return parsePlanSession(JSON.parse(raw));
  } catch {
    return null;
  }
}
