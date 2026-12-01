export const PUZZLE_COUNTS = [10, 15, 20] as const;

export const PATTERN_SETS = [
  { id: 'basic', label: 'Basic', hint: 'Adding the same amount, multiplying, and two sequences woven together' },
  { id: 'all', label: 'All patterns', hint: 'Adds growing steps, sums of the two before, squares and alternating operations' },
] as const;
export type PatternSet = (typeof PATTERN_SETS)[number]['id'];

export interface NumSeqSettings {
  puzzles: number;
  patterns: PatternSet;
}

export const DEFAULT_SETTINGS: NumSeqSettings = { puzzles: 10, patterns: 'all' };

export function normalizeSettings(raw: unknown): NumSeqSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<NumSeqSettings>;
  const puzzles = Number(r.puzzles);
  return {
    puzzles: (PUZZLE_COUNTS as readonly number[]).includes(puzzles) ? puzzles : DEFAULT_SETTINGS.puzzles,
    patterns: PATTERN_SETS.some((p) => p.id === r.patterns) ? (r.patterns as PatternSet) : DEFAULT_SETTINGS.patterns,
  };
}

export function describeSettings(s: NumSeqSettings): string {
  return `${s.puzzles} puzzles · ${s.patterns === 'all' ? 'all patterns' : 'basic'}`;
}
