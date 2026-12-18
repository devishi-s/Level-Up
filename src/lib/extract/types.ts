import type { ExtractedProfile, SourceType } from "@/types/models";

export interface TextExtractionInput {
  text: string;
  sourceType: SourceType;
  sourceReference: string;
}

export interface SkillExtractor {
  readonly name: string;
  extractFromText(input: TextExtractionInput): ExtractedProfile;
}
