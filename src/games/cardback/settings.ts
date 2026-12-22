export const MIN_N = 1;
export const MAX_N = 4;
export const TRIAL_COUNTS = [20, 30, 40] as const;

export const DIMENSIONS = [
  { id: 'suit', label: 'Suit', hint: 'Is the suit the same as the card N back? Match or No.' },
  { id: 'rank', label: 'Rank', hint: 'Is the rank the same as the card N back? Match or No.' },
  { id: 'both', label: 'Suit & rank', hint: 'Four answers: same suit, same rank, same card (both) or neither.' },
] as const;
export type Dimension = (typeof DIMENSIONS)[number]['id'];

/** How long each of the first N cards stays up on its own: there is nothing N back to compare yet. */
export const INTRO_MS = 1300;
/** Blank gap after a card (with the feedback for an answer), so a repeat is seen as a new card. */
export const GAP_MS = 400;
/** Blank gap between the first N cards. */
export const INTRO_GAP_MS = 200;

export interface CardBackSettings {
  n: number;
  dimension: Dimension;
  /** Cards to answer (the first N are only shown). */
  trials: number;
}

export const DEFAULT_SETTINGS: CardBackSettings = { n: 2, dimension: 'suit', trials: 30 };

export function normalizeSettings(raw: unknown): CardBackSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CardBackSettings>;
  const n = Math.round(Number(r.n));
  const trials = Number(r.trials);
  return {
    n: Number.isFinite(n) ? Math.min(MAX_N, Math.max(MIN_N, n)) : DEFAULT_SETTINGS.n,
    dimension: DIMENSIONS.some((d) => d.id === r.dimension) ? (r.dimension as Dimension) : DEFAULT_SETTINGS.dimension,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export function dimensionOf(id: Dimension) {
  return DIMENSIONS.find((d) => d.id === id) ?? DIMENSIONS[0];
}

export function describeSettings(s: CardBackSettings): string {
  return `${s.n}-back · ${dimensionOf(s.dimension).label.toLowerCase()} · ${s.trials} cards`;
}
