import { parsePlanSession } from "@/lib/session/sessionShape";
import { clearPlanId, currentPlanId, ensurePlanId } from "@/lib/storage/planId";
import {
  deletePlanData,
  loadPlan,
  planStorageEnabled,
  savePlan,
} from "@/lib/storage/planStore";

function storageError(action: string, error: unknown): Response {
  console.error(`Plan ${action} failed`, error);
  return Response.json(
    { error: `Could not ${action} your plan right now. It is still saved in this tab.` },
    { status: 502 },
  );
}

export async function GET() {
  if (!planStorageEnabled()) return Response.json({ session: null, storage: false });
  const planId = await currentPlanId();
  if (!planId) return Response.json({ session: null, storage: true });
  try {
    return Response.json({ session: await loadPlan(planId), storage: true });
  } catch (error) {
    return storageError("load", error);
  }
}

export async function PUT(request: Request) {
  const session = parsePlanSession(await request.json().catch(() => null));
  if (!session) {
    return Response.json({ error: "That plan could not be read." }, { status: 400 });
  }
  if (!planStorageEnabled()) return Response.json({ saved: false, storage: false });
  try {
    await savePlan(await ensurePlanId(), session);
    return Response.json({ saved: true, storage: true });
  } catch (error) {
    return storageError("save", error);
  }
}

export async function DELETE() {
  const planId = await currentPlanId();
  if (planId) {
    try {
      await deletePlanData(planId);
    } catch (error) {
      console.error("Plan delete failed", error);
      return Response.json(
        { error: "Could not delete your data right now. Please try again." },
        { status: 502 },
      );
    }
    await clearPlanId();
  }
  return Response.json({ deleted: true });
}
