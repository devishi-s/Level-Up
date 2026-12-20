import { ruleBasedExtractor } from "@/lib/extract/ruleBasedExtractor";
import type { TextExtractionInput } from "@/lib/extract/types";
import { linkedInBlockedMessage } from "@/lib/ingest/linkedinGuard";
import type { ExtractedProfile, SourceType } from "@/types/models";

export type ExtractionEnhancer = (
  input: TextExtractionInput,
  base: ExtractedProfile,
) => Promise<ExtractedProfile>;

function isBareLinkedInLink(text: string): boolean {
  return Boolean(linkedInBlockedMessage(text)) && text.trim().split(/\s+/).length < 8;
}

export function ingestPastedText(
  text: string,
  options?: { sourceType?: SourceType; sourceReference?: string },
): ExtractedProfile {
  const sourceType = options?.sourceType ?? "pasted_text";
  const sourceReference = options?.sourceReference ?? "pasted-text";
  const blocked = linkedInBlockedMessage(text);
  if (blocked && isBareLinkedInLink(text)) {
    return { sourceType, sourceReference, skills: [], warnings: [blocked] };
  }

  const warnings: string[] = [];
  if (blocked) {
    warnings.push(
      "A LinkedIn link was ignored. Only the pasted text was used.",
    );
  }

  const result = ruleBasedExtractor.extractFromText({ text, sourceType, sourceReference });

  return { ...result, warnings: [...warnings, ...result.warnings] };
}

export async function ingestPastedTextEnhanced(
  text: string,
  enhance: ExtractionEnhancer,
  options?: { sourceType?: SourceType; sourceReference?: string },
): Promise<ExtractedProfile> {
  const base = ingestPastedText(text, options);
  if (isBareLinkedInLink(text)) return base;
  return enhance(
    { text, sourceType: base.sourceType, sourceReference: base.sourceReference },
    base,
  );
}
