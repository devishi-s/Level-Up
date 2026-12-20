import { enhanceWithBedrock } from "@/lib/extract/bedrockExtractor";
import { ingestPdfBytes, isStorablePdf } from "@/lib/ingest/pdf";
import { ensurePlanId } from "@/lib/storage/planId";
import { savePdf } from "@/lib/storage/planStore";
import { pdfBucketName } from "@/lib/aws/config";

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
  const profile = await ingestPdfBytes(bytes, file.name, enhanceWithBedrock);

  if (pdfBucketName() && isStorablePdf(bytes)) {
    try {
      await savePdf(await ensurePlanId(), file.name, bytes);
    } catch (error) {
      console.error("Storing the PDF failed", error);
    }
  }

  return Response.json(profile);
}
