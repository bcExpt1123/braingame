export const CARD_COUNTS = [4, 5, 6, 7, 8] as const;
export const START_TIMES = [800, 500, 300, 150] as const;
export const TRIAL_COUNTS = [15, 20, 30] as const;
/** Adaptive limits, ms. */
export const MIN_FLASH_MS = 40;
export const MAX_FLASH_MS = 1500;

export interface EdgeFlashSettings {
  cards: number;
  startMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: EdgeFlashSettings = { cards: 6, startMs: 500, trials: 20 };

export function normalizeSettings(raw: unknown): EdgeFlashSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof EdgeFlashSettings, unknown>>;
  const pick = <T extends number>(list: readonly T[], v: unknown, d: T): T => ((list as readonly number[]).includes(Number(v)) ? (Number(v) as T) : d);
  return {
    cards: pick(CARD_COUNTS, r.cards, DEFAULT_SETTINGS.cards),
    startMs: pick(START_TIMES, r.startMs, DEFAULT_SETTINGS.startMs),
    trials: pick(TRIAL_COUNTS, r.trials, DEFAULT_SETTINGS.trials),
  };
}

export function describeSettings(s: EdgeFlashSettings): string {
  return `${s.cards} cards · from ${s.startMs} ms · ${s.trials} trials`;
}
