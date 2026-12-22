export const START_COUNTS = [3, 4, 5, 6, 8] as const;
/** A new item joins the tray after every N unique picks; 0 = the tray never grows. */
export const GROWTH = [2, 3, 0] as const;
export const ROUND_COUNTS = [3, 5, 8] as const;

export interface UniquePicksSettings {
  start: number;
  growEvery: number;
  rounds: number;
}

export const DEFAULT_SETTINGS: UniquePicksSettings = { start: 4, growEvery: 2, rounds: 5 };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return raw != null && raw !== '' && list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): UniquePicksSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof UniquePicksSettings, unknown>>;
  return {
    start: pick(START_COUNTS, r.start, DEFAULT_SETTINGS.start),
    growEvery: pick(GROWTH, r.growEvery, DEFAULT_SETTINGS.growEvery),
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
  };
}

export function growthText(n: number): string {
  return n === 0 ? 'no growth' : `+1 every ${n}`;
}

export function describeSettings(s: UniquePicksSettings): string {
  return `${s.start} items · ${growthText(s.growEvery)} · ${s.rounds} rounds`;
}
