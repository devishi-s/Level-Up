export const SCORE_WEIGHTS = {
  relevance: 0.25,
  readiness: 0.2,
  gap: 0.2,
  leverage: 0.15,
  feasibility: 0.1,
  evidenceValue: 0.1,
} as const;

export type ScoreFactor = keyof typeof SCORE_WEIGHTS;

export const SCORE_FACTORS = Object.keys(SCORE_WEIGHTS) as ScoreFactor[];
