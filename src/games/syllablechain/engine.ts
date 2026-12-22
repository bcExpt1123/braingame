import { randomInt, type Rng } from '../../core/utils/random';
import { MAX_LENGTH, type SetId } from './settings';

export interface Syllable {
  /** Written on the card. */
  text: string;
  /** What the speech voice is given, spelled so it says the syllable rather than the letters. */
  say: string;
}

export const SYLLABLES: Record<SetId, readonly Syllable[]> = {
  open: [
    { text: 'ba', say: 'bah' },
    { text: 'mo', say: 'moh' },
    { text: 'ki', say: 'kee' },
    { text: 'lu', say: 'loo' },
    { text: 'se', say: 'say' },
    { text: 'no', say: 'noh' },
    { text: 'ti', say: 'tee' },
    { text: 'fu', say: 'foo' },
  ],
  a: [
    { text: 'ba', say: 'bah' },
    { text: 'da', say: 'dah' },
    { text: 'ka', say: 'kah' },
    { text: 'ma', say: 'mah' },
    { text: 'na', say: 'nah' },
    { text: 'la', say: 'lah' },
    { text: 'sa', say: 'sah' },
    { text: 'fa', say: 'fah' },
  ],
  close: [
    { text: 'ba', say: 'bah' },
    { text: 'pa', say: 'pah' },
    { text: 'da', say: 'dah' },
    { text: 'ta', say: 'tah' },
    { text: 'ga', say: 'gah' },
    { text: 'ka', say: 'kah' },
  ],
};

/**
 * A series of syllable indexes. The same syllable never comes twice in a row, and no syllable is used
 * more than twice (or three times past 8 items), so a series can't be a run of one sound.
 */
export function makeSeries(length: number, poolSize: number, rng: Rng = Math.random): number[] {
  const cap = length > 8 ? 3 : 2;
  const out: number[] = [];
  const count = new Array(poolSize).fill(0);
  while (out.length < length) {
    const s = randomInt(poolSize, rng);
    if (s === out[out.length - 1] || count[s] >= cap) continue;
    count[s]++;
    out.push(s);
  }
  return out;
}

/** Items in the right place, comparing position by position. */
export const rightCount = (series: readonly number[], given: readonly number[]) => series.filter((s, i) => given[i] === s).length;

/** Series get longer: one more after a series given back in full. */
export const nextLength = (length: number, right: number) => (right === length ? Math.min(MAX_LENGTH, length + 1) : length);

export interface RoundResult {
  round: number;
  length: number;
  right: number;
}

export interface ChainSummary {
  rounds: number;
  items: number;
  right: number;
  accuracy: number;
  perfect: number;
  /** Longest series given back in full (0 if none). */
  span: number;
}

export function summarize(results: readonly RoundResult[]): ChainSummary {
  const items = results.reduce((a, r) => a + r.length, 0);
  const right = results.reduce((a, r) => a + r.right, 0);
  const perfect = results.filter((r) => r.right === r.length);
  return {
    rounds: results.length,
    items,
    right,
    accuracy: items ? Math.round((right / items) * 100) : 0,
    perfect: perfect.length,
    span: perfect.reduce((m, r) => Math.max(m, r.length), 0),
  };
}
