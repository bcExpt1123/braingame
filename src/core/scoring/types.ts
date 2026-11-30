/** One line of a score breakdown, e.g. "Pairs found · 18 × 100 = +1800". */
export interface ScorePart {
  label: string;
  detail?: string;
  points: number;
}

export interface ScoreBreakdown {
  total: number;
  parts: ScorePart[];
  /** Applied to the sum of parts, e.g. content difficulty ×1.25. */
  multiplier?: { label: string; value: number };
}

/** Sums parts (never below 0), applies the multiplier and rounds. */
export function buildScore(parts: ScorePart[], multiplier?: ScoreBreakdown['multiplier']): ScoreBreakdown {
  const subtotal = Math.max(0, parts.reduce((sum, p) => sum + p.points, 0));
  const total = Math.round(subtotal * (multiplier?.value ?? 1));
  return { total, parts, multiplier };
}
