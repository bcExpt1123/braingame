export type Content = 'digits' | 'letters' | 'numbers';
export const CONTENTS: { id: Content; label: string }[] = [
  { id: 'digits', label: 'Digits' },
  { id: 'letters', label: 'Letters' },
  { id: 'numbers', label: 'Two-digit numbers' },
];

export const ROW_COUNTS = [5, 6, 7, 8, 10] as const;
export const ROW_TIMES = [150, 250, 400, 600] as const;
export const PYRAMID_COUNTS = [2, 3, 5] as const;

export interface NumberPyramidSettings {
  content: Content;
  rows: number;
  /** How long each row is shown, in ms. */
  rowMs: number;
  pyramids: number;
}

export const DEFAULT_SETTINGS: NumberPyramidSettings = { content: 'digits', rows: 7, rowMs: 250, pyramids: 3 };

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): NumberPyramidSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    content: CONTENTS.some((c) => c.id === r.content) ? (r.content as Content) : DEFAULT_SETTINGS.content,
    rows: pickNum(r.rows, ROW_COUNTS, DEFAULT_SETTINGS.rows),
    rowMs: pickNum(r.rowMs, ROW_TIMES, DEFAULT_SETTINGS.rowMs),
    pyramids: pickNum(r.pyramids, PYRAMID_COUNTS, DEFAULT_SETTINGS.pyramids),
  };
}

export const contentLabel = (c: Content) => CONTENTS.find((x) => x.id === c)?.label ?? c;

export function describeSettings(s: NumberPyramidSettings): string {
  return `${contentLabel(s.content).toLowerCase()} · ${s.rows} rows · ${s.rowMs} ms · ${s.pyramids} pyramids`;
}
