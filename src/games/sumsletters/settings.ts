export const START_SIZES = [2, 3, 4, 5] as const;
export type SumLevel = 'easy' | 'medium' | 'hard';
export const SUM_LEVELS: { id: SumLevel; label: string; example: string }[] = [
  { id: 'easy', label: 'Easy', example: '4 + 3 = 7' },
  { id: 'medium', label: 'Medium', example: '27 − 8 = 19' },
  { id: 'hard', label: 'Hard', example: '6 × 7 − 5 = 37' },
];
/** Time to check each sum, ms. */
export const SUM_TIMES = [3000, 5000, 8000] as const;
export const SET_COUNTS = [4, 6, 8] as const;

export interface SumsLettersSettings {
  startSize: number;
  sums: SumLevel;
  sumMs: number;
  sets: number;
}

export const DEFAULT_SETTINGS: SumsLettersSettings = { startSize: 3, sums: 'medium', sumMs: 5000, sets: 6 };

export function normalizeSettings(raw: unknown): SumsLettersSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown, list: readonly number[], d: number) => (list.includes(Number(v)) ? Number(v) : d);
  return {
    startSize: pick(r.startSize, START_SIZES, DEFAULT_SETTINGS.startSize),
    sums: SUM_LEVELS.some((l) => l.id === r.sums) ? (r.sums as SumLevel) : DEFAULT_SETTINGS.sums,
    sumMs: pick(r.sumMs, SUM_TIMES, DEFAULT_SETTINGS.sumMs),
    sets: pick(r.sets, SET_COUNTS, DEFAULT_SETTINGS.sets),
  };
}

export function describeSettings(s: SumsLettersSettings): string {
  return `start ${s.startSize} · ${s.sums} sums · ${s.sumMs / 1000} s each · ${s.sets} sets`;
}
