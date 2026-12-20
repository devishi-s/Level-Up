import { enhanceWithBedrock } from "@/lib/extract/bedrockExtractor";
import { ingestPastedTextEnhanced } from "@/lib/ingest/paste";

export async function POST(request: Request) {
  const body = (await request.json()) as { text?: string };
  const text = body.text?.trim() ?? "";
  if (!text) {
    return Response.json({ error: "Paste some profile text first." }, { status: 400 });
  }
  return Response.json(await ingestPastedTextEnhanced(text, enhanceWithBedrock));
}
