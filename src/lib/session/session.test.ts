import { describe, expect, it } from "vitest";
import { parsePlanSession, parsePlanSessionJson } from "@/lib/session/sessionShape";

const valid = {
  student: { id: "student-live", extracted: { skills: [] }, corrections: [] },
  target: { sourceType: "role_model", sourceReference: "role", skills: [], warnings: [] },
  roleId: "frontend-developer",
  breakPlan: { startDate: "2026-12-21", numberOfWeeks: 4, hoursPerWeek: 8 },
  progress: [{ milestoneId: "html", status: "demonstrated", timestamp: "2026-12-21T10:00:00Z" }],
  swaps: [],
};

describe("saved plan validation", () => {
  it("accepts a complete plan and keeps its progress", () => {
    const session = parsePlanSession(valid);
    expect(session?.roleId).toBe("frontend-developer");
    expect(session?.progress).toHaveLength(1);
    expect(parsePlanSessionJson(JSON.stringify(valid))?.breakPlan.hoursPerWeek).toBe(8);
  });

  it("fills safe defaults for optional parts", () => {
    const session = parsePlanSession({ ...valid, roleId: 7, progress: "x", swaps: undefined });
    expect(session?.roleId).toBe("ai-ml-engineer");
    expect(session?.progress).toEqual([]);
    expect(session?.swaps).toEqual([]);
  });

  it("rejects anything that is not a real plan", () => {
    expect(parsePlanSession(null)).toBeNull();
    expect(parsePlanSession([])).toBeNull();
    expect(parsePlanSession({ ...valid, student: undefined })).toBeNull();
    expect(parsePlanSession({ ...valid, target: { skills: "none" } })).toBeNull();
    expect(parsePlanSession({ ...valid, breakPlan: { startDate: 5, hoursPerWeek: 8 } })).toBeNull();
    expect(parsePlanSessionJson("{broken")).toBeNull();
    expect(parsePlanSessionJson(null)).toBeNull();
  });
});
