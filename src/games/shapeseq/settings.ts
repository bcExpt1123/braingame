export const RULE_COUNTS = [1, 2, 3] as const;
export const PUZZLE_COUNTS = [10, 15, 20] as const;
/** Seconds per puzzle; 0 = no limit. */
export const TIME_LIMITS = [0, 20, 10] as const;

export interface ShapeSeqSettings {
  /** How many features change at once (size, color, rotation, count). */
  rules: number;
  puzzles: number;
  /** Seconds per puzzle, 0 for none. */
  timeLimit: number;
}

export const DEFAULT_SETTINGS: ShapeSeqSettings = { rules: 2, puzzles: 10, timeLimit: 0 };

function listed(value: unknown, list: readonly number[], fallback: number): number {
  const n = Number(value);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): ShapeSeqSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ShapeSeqSettings>;
  return {
    rules: listed(r.rules, RULE_COUNTS, DEFAULT_SETTINGS.rules),
    puzzles: listed(r.puzzles, PUZZLE_COUNTS, DEFAULT_SETTINGS.puzzles),
    timeLimit: listed(r.timeLimit, TIME_LIMITS, DEFAULT_SETTINGS.timeLimit),
  };
}

export const timeLimitLabel = (sec: number) => (sec ? `${sec} s each` : 'no time limit');

export function describeSettings(s: ShapeSeqSettings): string {
  return `${s.rules} ${s.rules === 1 ? 'rule' : 'rules'} · ${s.puzzles} puzzles · ${timeLimitLabel(s.timeLimit)}`;
}
