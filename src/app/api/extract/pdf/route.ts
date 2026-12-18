import { ingestPdfBytes } from "@/lib/ingest/pdf";

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Upload a PDF file." }, { status: 400 });
  }
  if (file.type && file.type !== "application/pdf") {
    return Response.json({ error: "Only PDF uploads are supported." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  return Response.json(await ingestPdfBytes(bytes, file.name));
}
