export const PIECE_SIZES = [3, 4, 5, 6] as const;
export const ROUND_COUNTS = [10, 15, 20] as const;
/** Seconds per puzzle. */
export const PUZZLE_TIMES = [20, 12, 8] as const;

export interface PackItSettings {
  /** Squares per piece. */
  size: number;
  /** When on, pieces may be flipped over: the right piece can be shown as a mirror image. */
  flips: boolean;
  rounds: number;
  puzzleSec: number;
}

export const DEFAULT_SETTINGS: PackItSettings = { size: 4, flips: false, rounds: 15, puzzleSec: 12 };

const pick = (list: readonly number[], v: unknown, d: number) => (list.includes(Number(v)) ? Number(v) : d);

export function normalizeSettings(raw: unknown): PackItSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PackItSettings>;
  return {
    size: pick(PIECE_SIZES, r.size, DEFAULT_SETTINGS.size),
    flips: typeof r.flips === 'boolean' ? r.flips : DEFAULT_SETTINGS.flips,
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
    puzzleSec: pick(PUZZLE_TIMES, r.puzzleSec, DEFAULT_SETTINGS.puzzleSec),
  };
}

export function describeSettings(s: PackItSettings): string {
  return `${s.size}-square pieces${s.flips ? ' · flips' : ''} · ${s.rounds} rounds · ${s.puzzleSec} s each`;
}
