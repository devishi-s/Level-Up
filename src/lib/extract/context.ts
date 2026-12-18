import type { ApplicationSignal, EvidenceType } from "@/types/models";

export interface TextChunk {
  text: string;
  heading: string;
}

const HEADING =
  /^(skills?|technical skills|technologies|tools|projects?|experience|work experience|education|certifications?|currently learning|learning now)\b[:\s-]*$/i;

export function splitIntoChunks(text: string): TextChunk[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const chunks: TextChunk[] = [];
  let heading = "";

  for (const line of lines) {
    if (HEADING.test(line) || /^(skills?|projects?|experience|education|currently learning)\s*:/i.test(line)) {
      heading = line.replace(/:.*/, "").trim();
      const rest = line.includes(":") ? line.slice(line.indexOf(":") + 1).trim() : "";
      if (rest) {
        chunks.push({ text: rest, heading });
      }
      continue;
    }
    chunks.push({ text: line, heading });
  }

  return chunks.length > 0 ? chunks : [{ text, heading: "" }];
}

export function inferSignal(chunk: TextChunk): ApplicationSignal {
  const haystack = `${chunk.heading} ${chunk.text}`.toLowerCase();

  if (
    /currently learning|in progress|learning now|studying|practicing|practising/.test(
      haystack,
    )
  ) {
    return "in_progress";
  }

  if (
    /project|built|build|implemented|developed|trained|deployed|created|shipped|analysed|analyzed|cleaned/.test(
      haystack,
    )
  ) {
    return "demonstrated";
  }

  return "claimed";
}

export function inferEvidenceType(
  chunk: TextChunk,
  signal: ApplicationSignal,
): EvidenceType {
  const haystack = `${chunk.heading} ${chunk.text}`.toLowerCase();

  if (signal === "in_progress") {
    return "self_report";
  }
  if (/github|repository|repo/.test(haystack)) {
    return "repository";
  }
  if (/project|built|implemented|developed|trained|deployed/.test(haystack)) {
    return "project";
  }
  if (/intern|engineer|experience|worked|work /.test(haystack)) {
    return "work";
  }
  if (/certif/.test(haystack)) {
    return "certification";
  }
  if (/course|education|b\.tech|degree/.test(haystack)) {
    return "course";
  }
  return "self_report";
}

export function confidenceFor(
  signal: ApplicationSignal,
  evidenceType: EvidenceType,
): number {
  if (signal === "demonstrated" && (evidenceType === "project" || evidenceType === "repository" || evidenceType === "work")) {
    return 0.88;
  }
  if (signal === "demonstrated") {
    return 0.78;
  }
  if (signal === "in_progress") {
    return 0.52;
  }
  return 0.62;
}
