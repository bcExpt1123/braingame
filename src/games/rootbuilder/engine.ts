import { shuffle, type Rng } from '../../core/utils/random';
import { PREFIXES, SUFFIXES, type AffixSet } from './affixes';
import { ROOTS } from './roots';
import { RAW } from './wordList';

/** A root is only dealt when it has at least this many words with the chosen affixes. */
export const MIN_WORDS = 4;

/** Words built from `root` using only affixes in the set, with the affixes each one uses ("un-", "-ful"). */
export function wordsFor(root: string, set: AffixSet): Map<string, string[]> {
  const allowed = new Set([...PREFIXES[set].map((p) => `${p}-`), ...SUFFIXES[set].map((s) => `-${s}`)]);
  const out = new Map<string, string[]>();
  for (const pair of (RAW[root] ?? '').split(' ')) {
    if (!pair) continue;
    const [word, tags] = pair.split(':');
    const affixes = tags.match(/[a-z]+-|-[a-z]+/g) ?? [];
    if (affixes.length > 0 && affixes.every((a) => allowed.has(a))) out.set(word, affixes);
  }
  return out;
}

export function playableRoots(set: AffixSet): string[] {
  return ROOTS.filter((r) => wordsFor(r, set).size >= MIN_WORDS);
}

export function chooseRoots(count: number, set: AffixSet, rng: Rng = Math.random): string[] {
  return shuffle(playableRoots(set), rng).slice(0, count);
}

export type Verdict = 'ok' | 'repeat' | 'root' | 'unknown' | 'empty';

export interface Check {
  verdict: Verdict;
  word: string;
  affixes: string[];
}

export function checkWord(root: string, typed: string, found: ReadonlySet<string>, words: ReadonlyMap<string, string[]>): Check {
  const word = typed.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return { verdict: 'empty', word, affixes: [] };
  if (word === root) return { verdict: 'root', word, affixes: [] };
  if (found.has(word)) return { verdict: 'repeat', word, affixes: words.get(word) ?? [] };
  const affixes = words.get(word);
  if (!affixes) return { verdict: 'unknown', word, affixes: [] };
  return { verdict: 'ok', word, affixes };
}

/** Points for a word: 5 per letter + 15 per affix ("unhelpful": 45 + 30 = 75). */
export function wordPoints(word: string, affixCount: number): number {
  return 5 * word.length + 15 * affixCount;
}

/** Tapping an affix chip: a prefix goes in front, a suffix at the end (the root is used when the box is empty). */
export function applyAffix(text: string, root: string, affix: string): string {
  const base = text.trim() || root;
  return affix.endsWith('-') ? affix.slice(0, -1) + base : base + affix.slice(1);
}

export interface RootResult {
  root: string;
  found: string[];
  points: number;
  possible: number;
  /** Most affixes in one word found. */
  mostAffixes: number;
}

export interface RootBuilderSummary {
  words: number;
  points: number;
  possible: number;
  /** Words found, % of all there were. */
  coverage: number;
  longest: string;
  mostAffixes: number;
}

export function summarize(results: readonly RootResult[]): RootBuilderSummary {
  const all = results.flatMap((r) => r.found);
  const possible = results.reduce((s, r) => s + r.possible, 0);
  return {
    words: all.length,
    points: results.reduce((s, r) => s + r.points, 0),
    possible,
    coverage: possible ? Math.round((all.length / possible) * 100) : 0,
    longest: all.reduce((a, w) => (w.length > a.length ? w : a), ''),
    mostAffixes: results.reduce((m, r) => Math.max(m, r.mostAffixes), 0),
  };
}
