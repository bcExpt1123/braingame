export const CONTENT_TYPES = ['numbers', 'letters', 'alternating'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_LABELS: Record<ContentType, string> = {
  numbers: 'Numbers (1, 2, 3…)',
  letters: 'Letters (A, B, C…)',
  alternating: 'Alternating (1, A, 2, B…)',
};

export const MIN_SIZE = 3;
export const MAX_SIZE = 7;

export interface SchulteSettings {
  size: number;
  content: ContentType;
  /** Shuffle the whole grid after every correct tap. */
  shuffle: boolean;
  /** Dim cells that were already found. */
  markFound: boolean;
}

export const DEFAULT_SETTINGS: SchulteSettings = {
  size: 5,
  content: 'numbers',
  shuffle: false,
  markFound: true,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): SchulteSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SchulteSettings>;
  return {
    size: clampInt(r.size, MIN_SIZE, MAX_SIZE, DEFAULT_SETTINGS.size),
    content: CONTENT_TYPES.includes(r.content as ContentType) ? (r.content as ContentType) : DEFAULT_SETTINGS.content,
    shuffle: typeof r.shuffle === 'boolean' ? r.shuffle : DEFAULT_SETTINGS.shuffle,
    markFound: typeof r.markFound === 'boolean' ? r.markFound : DEFAULT_SETTINGS.markFound,
  };
}

export function describeSettings(s: SchulteSettings): string {
  const extras = [s.shuffle && 'shuffle', !s.markFound && 'no marks'].filter(Boolean);
  const content = s.content === 'alternating' ? 'alternating' : s.content;
  return `${s.size}×${s.size} · ${content}${extras.length ? ` · ${extras.join(', ')}` : ''}`;
}
