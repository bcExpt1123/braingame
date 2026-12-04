/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;

/** How many different symbols can appear. */
export const SYMBOL_COUNTS = [3, 4, 6] as const;
export type SymbolCount = (typeof SYMBOL_COUNTS)[number];

/** Share of symbols that are the same as the one before, in percent. */
export const MATCH_RATES = [33, 50, 67] as const;
export type MatchRate = (typeof MATCH_RATES)[number];

/** How long the very first symbol stays up on its own: there is nothing before it to compare. */
export const FIRST_MS = 1200;
/** Blank gap between symbols, so a repeat is seen as a new card. Answers in the gap are ignored. */
export const GAP_MS = 120;

export interface SameLastSettings {
  durationSec: number;
  symbols: SymbolCount;
  matchPct: MatchRate;
}

export const DEFAULT_SETTINGS: SameLastSettings = {
  durationSec: 60,
  symbols: 4,
  matchPct: 50,
};

export function normalizeSettings(raw: unknown): SameLastSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SameLastSettings>;
  const duration = Number(r.durationSec);
  const symbols = Number(r.symbols);
  const pct = Number(r.matchPct);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    symbols: (SYMBOL_COUNTS as readonly number[]).includes(symbols) ? (symbols as SymbolCount) : DEFAULT_SETTINGS.symbols,
    matchPct: (MATCH_RATES as readonly number[]).includes(pct) ? (pct as MatchRate) : DEFAULT_SETTINGS.matchPct,
  };
}

export function describeSettings(s: SameLastSettings): string {
  return `${s.durationSec} s · ${s.symbols} symbols · ${s.matchPct}% same`;
}
