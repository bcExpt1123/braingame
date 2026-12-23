export const LENGTHS = [8, 12, 16, 20] as const;
/** How long each word shows while studying, ms. */
export const WORD_TIMES = [1000, 2000, 3000] as const;
export const TRY_COUNTS = [1, 2, 3, 4] as const;
export type ListKind = 'grouped' | 'unrelated';
export const LIST_KINDS: { id: ListKind; label: string }[] = [
  { id: 'grouped', label: 'Grouped by topic' },
  { id: 'unrelated', label: 'Unrelated' },
];

export interface WordListSettings {
  length: number;
  wordMs: number;
  tries: number;
  kind: ListKind;
  /** About 20 s of easy sums between studying and recalling. */
  delay: boolean;
}

export const DEFAULT_SETTINGS: WordListSettings = { length: 12, wordMs: 2000, tries: 3, kind: 'unrelated', delay: true };

export function normalizeSettings(raw: unknown): WordListSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown, list: readonly number[], d: number) => (list.includes(Number(v)) ? Number(v) : d);
  return {
    length: pick(r.length, LENGTHS, DEFAULT_SETTINGS.length),
    wordMs: pick(r.wordMs, WORD_TIMES, DEFAULT_SETTINGS.wordMs),
    tries: pick(r.tries, TRY_COUNTS, DEFAULT_SETTINGS.tries),
    kind: LIST_KINDS.some((k) => k.id === r.kind) ? (r.kind as ListKind) : DEFAULT_SETTINGS.kind,
    delay: typeof r.delay === 'boolean' ? r.delay : DEFAULT_SETTINGS.delay,
  };
}

export function describeSettings(s: WordListSettings): string {
  return `${s.length} words · ${s.wordMs / 1000} s each · ${s.tries} ${s.tries === 1 ? 'try' : 'tries'} · ${s.kind}${s.delay ? ' · delay' : ''}`;
}
