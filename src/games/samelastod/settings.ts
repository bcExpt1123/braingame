/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** How many different symbols can appear. At least 4, so "neither" always has two or more symbols to choose from. */
export const SYMBOL_COUNTS = [4, 5, 6] as const;
export type SymbolCount = (typeof SYMBOL_COUNTS)[number];

/** Each of the first two symbols stays up this long on its own: there is nothing two back to compare yet. */
export const INTRO_MS = 1000;
/** Blank gap between symbols, so a repeat is seen as a new card. Answers in the gap are ignored. */
export const GAP_MS = 100;
/** Time to answer each symbol. No answer in time counts as a miss. */
export const ANSWER_MS = 2000;

export interface SameLastOverdriveSettings {
  durationSec: number;
  symbols: SymbolCount;
}

export const DEFAULT_SETTINGS: SameLastOverdriveSettings = { durationSec: 60, symbols: 5 };

export function normalizeSettings(raw: unknown): SameLastOverdriveSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SameLastOverdriveSettings>;
  const duration = Number(r.durationSec);
  const symbols = Number(r.symbols);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    symbols: (SYMBOL_COUNTS as readonly number[]).includes(symbols) ? (symbols as SymbolCount) : DEFAULT_SETTINGS.symbols,
  };
}

export function describeSettings(s: SameLastOverdriveSettings): string {
  return `${s.durationSec} s · ${s.symbols} symbols`;
}
