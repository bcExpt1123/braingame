export const DOT_RANGES = [
  { id: 'few', label: 'Few', hint: '10–20 dots', min: 10, max: 20 },
  { id: 'some', label: 'Some', hint: '20–40 dots', min: 20, max: 40 },
  { id: 'many', label: 'Many', hint: '40–70 dots', min: 40, max: 70 },
] as const;
export type DotRange = (typeof DOT_RANGES)[number]['id'];

export const CLOSENESS = [
  { id: 'easy', label: 'Easy', hint: 'The bigger side has 62–72% of the dots' },
  { id: 'normal', label: 'Normal', hint: 'The bigger side has 56–62% of the dots' },
  { id: 'hard', label: 'Hard', hint: 'The bigger side has 52–56% of the dots' },
] as const;
export type Closeness = (typeof CLOSENESS)[number]['id'];

export const ROUNDS = [10, 20, 30] as const;
/** Seconds to answer each board. */
export const ITEM_TIMES = [3, 5, 8] as const;

export interface FairSplitSettings {
  dots: DotRange;
  closeness: Closeness;
  rounds: number;
  itemSec: number;
}

export const DEFAULT_SETTINGS: FairSplitSettings = { dots: 'some', closeness: 'normal', rounds: 20, itemSec: 5 };

export function normalizeSettings(raw: unknown): FairSplitSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FairSplitSettings>;
  const rounds = Number(r.rounds);
  const itemSec = Number(r.itemSec);
  return {
    dots: DOT_RANGES.some((d) => d.id === r.dots) ? (r.dots as DotRange) : DEFAULT_SETTINGS.dots,
    closeness: CLOSENESS.some((c) => c.id === r.closeness) ? (r.closeness as Closeness) : DEFAULT_SETTINGS.closeness,
    rounds: (ROUNDS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
    itemSec: (ITEM_TIMES as readonly number[]).includes(itemSec) ? itemSec : DEFAULT_SETTINGS.itemSec,
  };
}

export function dotRange(id: DotRange) {
  return DOT_RANGES.find((d) => d.id === id) ?? DOT_RANGES[1];
}

export function describeSettings(s: FairSplitSettings): string {
  const d = dotRange(s.dots);
  return `${d.min}–${d.max} dots · ${s.closeness} · ${s.rounds} boards · ${s.itemSec} s`;
}
