import { extractText } from "unpdf";
import {
  ingestPastedText,
  ingestPastedTextEnhanced,
  type ExtractionEnhancer,
} from "@/lib/ingest/paste";
import type { ExtractedProfile } from "@/types/models";

const MAX_PDF_BYTES = 2 * 1024 * 1024;

export async function ingestPdfBytes(
  bytes: Uint8Array,
  fileName = "resume.pdf",
  enhance?: ExtractionEnhancer,
): Promise<ExtractedProfile> {
  if (bytes.byteLength === 0) {
    return emptyPdf(fileName, "The PDF file is empty.");
  }
  if (bytes.byteLength > MAX_PDF_BYTES) {
    return emptyPdf(fileName, "PDF must be 2 MB or smaller.");
  }
  if (!looksLikePdf(bytes)) {
    return emptyPdf(fileName, "Only PDF uploads are supported.");
  }

  const extracted = await extractText(bytes, { mergePages: true });
  const text = extracted.text.trim();
  if (!text) {
    return emptyPdf(fileName, "No readable text was found in this PDF.");
  }

  const options = { sourceType: "resume_pdf" as const, sourceReference: fileName };
  return enhance
    ? ingestPastedTextEnhanced(text, enhance, options)
    : ingestPastedText(text, options);
}

/** True when the bytes passed every check and are worth keeping. */
export function isStorablePdf(bytes: Uint8Array): boolean {
  return bytes.byteLength > 0 && bytes.byteLength <= MAX_PDF_BYTES && looksLikePdf(bytes);
}

function looksLikePdf(bytes: Uint8Array): boolean {
  const header = String.fromCharCode(...bytes.slice(0, 4));
  return header === "%PDF";
}

function emptyPdf(fileName: string, warning: string): ExtractedProfile {
  return {
    sourceType: "resume_pdf",
    sourceReference: fileName,
    skills: [],
    warnings: [warning],
  };
}
