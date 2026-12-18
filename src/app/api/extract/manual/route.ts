import { ingestManualSkills, type ManualSkillInput } from "@/lib/ingest/manual";

export async function POST(request: Request) {
  const body = (await request.json()) as { skills?: ManualSkillInput[] };
  if (!body.skills?.length) {
    return Response.json({ error: "Add at least one skill." }, { status: 400 });
  }
  return Response.json(ingestManualSkills(body.skills));
}
