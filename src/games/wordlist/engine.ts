import { round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { editDistance } from '../wordpairs/engine';
import type { ListKind } from './settings';
import { ALL_WORDS, TOPICS } from './words';

export { editDistance };

/** Topics used in a grouped list: the words split evenly across them. */
export const GROUPED_TOPICS = 4;

/**
 * A list of `length` words. Grouped: {@link GROUPED_TOPICS} topics with an even share each,
 * shuffled together so the groups are there to find. Unrelated: as few words per topic as
 * possible (at most 2 for 20 words).
 */
export function makeList(length: number, kind: ListKind, rng: Rng = Math.random): string[] {
  const topics = shuffle(Object.keys(TOPICS), rng);
  if (kind === 'grouped') {
    const use = topics.slice(0, GROUPED_TOPICS);
    const words = use.flatMap((t, i) => shuffle(TOPICS[t], rng).slice(0, Math.floor(length / GROUPED_TOPICS) + (i < length % GROUPED_TOPICS ? 1 : 0)));
    return shuffle(words, rng);
  }
  const perTopic = Math.ceil(length / topics.length);
  const pools = topics.map((t) => shuffle(TOPICS[t], rng).slice(0, perTopic));
  const words: string[] = [];
  // Round-robin across topics so neighbours in the list never share a topic when it can be helped.
  for (let k = 0; k < perTopic && words.length < length; k++) for (const p of pools) if (words.length < length && p[k]) words.push(p[k]);
  return shuffle(words, rng);
}

/** Letters a typed word may be off by and still count, by the list word's length. */
export const typoAllowance = (word: string) => (word.length >= 7 ? 2 : word.length >= 4 ? 1 : 0);

export type Recall =
  | { kind: 'hit'; word: string; typo: boolean }
  | { kind: 'repeat'; word: string }
  | { kind: 'intrusion'; typed: string }
  | { kind: 'empty' };

/**
 * Matches a typed answer to the list. An exact list word is a hit. A small typo counts when it can
 * only mean one list word and isn't itself another word we know. Saying a word again is a repeat
 * (no penalty); anything else is an intrusion.
 */
export function matchRecall(typed: string, list: readonly string[], already: ReadonlySet<string>): Recall {
  const t = typed.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return { kind: 'empty' };
  let word: string | null = list.includes(t) ? t : null;
  let typo = false;
  if (!word && !ALL_WORDS.includes(t)) {
    const near = list.filter((w) => {
      const allow = typoAllowance(w);
      return allow > 0 && Math.abs(w.length - t.length) <= allow && editDistance(t, w) <= allow;
    });
    if (near.length === 1) {
      word = near[0];
      typo = true;
    }
  }
  if (!word) return { kind: 'intrusion', typed: t };
  if (already.has(word)) return { kind: 'repeat', word };
  return { kind: 'hit', word, typo };
}

export interface TryResult {
  recalled: string[];
  intrusions: string[];
  repeats: number;
  typos: number;
}

/** Share of the list recalled across all tries, by third of the list: start, middle, end. */
export function byPart(list: readonly string[], tries: readonly TryResult[]): { label: string; pct: number }[] {
  const n = list.length;
  const cut = [0, Math.round(n / 3), Math.round((2 * n) / 3), n];
  return ['Start', 'Middle', 'End'].map((label, p) => {
    const part = list.slice(cut[p], cut[p + 1]);
    const hits = tries.reduce((s, t) => s + part.filter((w) => t.recalled.includes(w)).length, 0);
    const total = part.length * tries.length;
    return { label, pct: total ? round((hits / total) * 100) : 0 };
  });
}

export interface Summary {
  tries: number;
  /** Words recalled on each try. */
  perTry: number[];
  recalled: number;
  intrusions: number;
  best: number;
  parts: { label: string; pct: number }[];
}

export function summarize(list: readonly string[], tries: readonly TryResult[]): Summary {
  const perTry = tries.map((t) => t.recalled.length);
  return {
    tries: tries.length,
    perTry,
    recalled: perTry.reduce((a, b) => a + b, 0),
    intrusions: tries.reduce((s, t) => s + t.intrusions.length, 0),
    best: perTry.length ? Math.max(...perTry) : 0,
    parts: byPart(list, tries),
  };
}

/** An easy sum for the delay: right half the time, wrong ones off by 1 or 2. */
export function easySum(rng: Rng = Math.random): { text: string; correct: boolean } {
  const a = 2 + randomInt(8, rng);
  const b = 2 + randomInt(8, rng);
  const plus = rng() < 0.5 || b > a;
  const value = plus ? a + b : a - b;
  const correct = rng() < 0.5;
  const shown = correct ? value : value + (rng() < 0.5 || value < 2 ? 1 : -1) * (1 + randomInt(2, rng));
  return { text: `${a} ${plus ? '+' : '−'} ${b} = ${Math.max(0, shown)}`, correct: correct || Math.max(0, shown) === value };
}
