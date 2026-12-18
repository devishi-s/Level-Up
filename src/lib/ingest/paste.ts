import { ruleBasedExtractor } from "@/lib/extract/ruleBasedExtractor";
import { linkedInBlockedMessage } from "@/lib/ingest/linkedinGuard";
import type { ExtractedProfile, SourceType } from "@/types/models";

export function ingestPastedText(
  text: string,
  options?: { sourceType?: SourceType; sourceReference?: string },
): ExtractedProfile {
  const blocked = linkedInBlockedMessage(text);
  if (blocked && text.trim().split(/\s+/).length < 8) {
    return {
      sourceType: options?.sourceType ?? "pasted_text",
      sourceReference: options?.sourceReference ?? "pasted-text",
      skills: [],
      warnings: [blocked],
    };
  }

  const warnings: string[] = [];
  if (blocked) {
    warnings.push(
      "A LinkedIn link was ignored. Only the pasted text was used.",
    );
  }

  const result = ruleBasedExtractor.extractFromText({
    text,
    sourceType: options?.sourceType ?? "pasted_text",
    sourceReference: options?.sourceReference ?? "pasted-text",
  });

  return { ...result, warnings: [...warnings, ...result.warnings] };
}
