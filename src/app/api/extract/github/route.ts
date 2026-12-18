import { ingestGithubProfile } from "@/lib/ingest/github";

export async function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username") ?? "";
  if (!username.trim()) {
    return Response.json({ error: "Enter a GitHub username." }, { status: 400 });
  }
  return Response.json(await ingestGithubProfile(username));
}
