export const CONTENT_TYPES = ['number', 'letter', 'letter-number', 'symbol'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_LABELS: Record<ContentType, string> = {
  number: 'Numbers',
  letter: 'Letters',
  'letter-number': 'Letter + number',
  symbol: 'Symbols',
};

export const MODES = ['time', 'count'] as const;
export type Mode = (typeof MODES)[number];

export const MODE_LABELS: Record<Mode, string> = {
  time: 'Time mode',
  count: 'Count mode',
};

export const MODE_HINTS: Record<Mode, string> = {
  time: 'Scored by how long you take to find every pair.',
  count: 'Scored by how many cards you click to find every pair.',
};

export const MIN_SIZE = 2;
export const MAX_SIZE = 10;

export interface ConcentrationSettings {
  mode: Mode;
  /** Board is size × size. */
  size: number;
  contentType: ContentType;
  /** How long a wrong pair stays visible. */
  mismatchDelayMs: number;
}

export const DEFAULT_SETTINGS: ConcentrationSettings = {
  mode: 'time',
  size: 6,
  contentType: 'number',
  mismatchDelayMs: 800,
};

export function pairCount(size: number): number {
  return Math.floor((size * size) / 2);
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): ConcentrationSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ConcentrationSettings>;
  return {
    mode: MODES.includes(r.mode as Mode) ? (r.mode as Mode) : DEFAULT_SETTINGS.mode,
    size: clampInt(r.size, MIN_SIZE, MAX_SIZE, DEFAULT_SETTINGS.size),
    contentType: CONTENT_TYPES.includes(r.contentType as ContentType)
      ? (r.contentType as ContentType)
      : DEFAULT_SETTINGS.contentType,
    mismatchDelayMs: clampInt(r.mismatchDelayMs, 200, 5000, DEFAULT_SETTINGS.mismatchDelayMs),
  };
}

export function describeSettings(s: ConcentrationSettings): string {
  return `${MODE_LABELS[s.mode]} · ${s.size}×${s.size} · ${pairCount(s.size)} pairs · ${CONTENT_LABELS[s.contentType].toLowerCase()}`;
}
