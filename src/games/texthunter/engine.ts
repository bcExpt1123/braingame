import { median } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { passagesFor, PASSAGES, type Passage } from './passages';
import type { TextHunterSettings } from './settings';

// ---------- text ----------

export interface Token {
  text: string;
  /** Lower case without punctuation at either end: how answers are matched. */
  norm: string;
  para: number;
  /** Starts a new line inside its paragraph (a single line break in the text). */
  br: boolean;
}

export const normToken = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  text.split(/\n\s*\n/).forEach((para, pi) => {
    para
      .trim()
      .split('\n')
      .forEach((line, li) => {
        line
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .forEach((w, wi) => out.push({ text: w, norm: normToken(w), para: pi, br: li > 0 && wi === 0 }));
      });
  });
  return out;
}

/** Every place (first and last token index) where `phrase` appears in `tokens`, word by word. */
export function findSpans(tokens: Token[], phrase: string): [number, number][] {
  const want = phrase.split(/\s+/).map(normToken).filter(Boolean);
  const spans: [number, number][] = [];
  if (!want.length) return spans;
  for (let i = 0; i + want.length <= tokens.length; i++) {
    if (want.every((w, k) => tokens[i + k].norm === w)) spans.push([i, i + want.length - 1]);
  }
  return spans;
}

/** Common short words never used as word targets. */
const STOP = new Set(
  'about above after again along also among another around because been before being below between both cannot could every first from have having here into itself just more most much must never only other over same should since some still such than that their them then there these they this those through under until very were what when where which while whose with would your yours'.split(' '),
);

/** Words that can be word targets: at least 5 letters, letters only, not a common word, once in the passage. */
export function wordCandidates(tokens: Token[]): number[] {
  const count = new Map<string, number>();
  for (const t of tokens) count.set(t.norm, (count.get(t.norm) ?? 0) + 1);
  const out: number[] = [];
  tokens.forEach((t, i) => {
    if (t.norm.length >= 5 && /^\p{L}+$/u.test(t.norm) && !STOP.has(t.norm) && count.get(t.norm) === 1) out.push(i);
  });
  return out;
}

// ---------- rounds ----------

export type TargetKind = 'word' | 'fact';

export interface Round {
  passageId: string;
  kind: TargetKind;
  /** What to find, as shown before the page. */
  prompt: string;
  /** The answer text. */
  answer: string;
  /** First and last token of the answer. */
  span: [number, number];
  words: number;
  parMs: number;
}

/** Par time: 1 s + 20 ms per word of the passage, × 1.5 for a fact (the question must be thought about). */
export function parMs(words: number, kind: TargetKind): number {
  return Math.round((1000 + 20 * words) * (kind === 'fact' ? 1.5 : 1));
}

const tokenCache = new Map<string, Token[]>();
export function passageTokens(p: Pick<Passage, 'id' | 'text'>): Token[] {
  let t = tokenCache.get(p.id);
  if (!t) {
    t = tokenize(p.text);
    tokenCache.set(p.id, t);
  }
  return t;
}

export const passageById = (id: string) => PASSAGES.find((p) => p.id === id);

/**
 * Deals the rounds. Passages of the chosen length are used in shuffled order and come round again
 * when there are more rounds than passages, never with the same target twice. Mixed games take turns
 * between facts and words.
 */
export function makeRounds(settings: TextHunterSettings, rng: Rng = Math.random): Round[] {
  const passages = shuffle(passagesFor(settings.length), rng);
  if (!passages.length) return [];
  const usedFacts = new Map<string, Set<number>>();
  const usedWords = new Map<string, Set<number>>();
  const factFirst = rng() < 0.5;
  const rounds: Round[] = [];
  for (let i = 0; i < settings.rounds; i++) {
    const p = passages[i % passages.length];
    const tokens = passageTokens(p);
    let kind: TargetKind = settings.target === 'mixed' ? ((i % 2 === 0) === factFirst ? 'fact' : 'word') : settings.target;
    const uf = usedFacts.get(p.id) ?? new Set<number>();
    usedFacts.set(p.id, uf);
    const uw = usedWords.get(p.id) ?? new Set<number>();
    usedWords.set(p.id, uw);
    const freeFacts = p.facts.map((_, k) => k).filter((k) => !uf.has(k));
    if (kind === 'fact' && !freeFacts.length) kind = 'word';
    if (kind === 'fact') {
      const k = shuffle(freeFacts, rng)[0];
      uf.add(k);
      const f = p.facts[k];
      const span = findSpans(tokens, f.a)[0] ?? [0, 0];
      rounds.push({ passageId: p.id, kind, prompt: f.q, answer: f.a, span, words: tokens.length, parMs: parMs(tokens.length, kind) });
    } else {
      const free = wordCandidates(tokens).filter((k) => !uw.has(k));
      const k = shuffle(free.length ? free : wordCandidates(tokens), rng)[0];
      uw.add(k);
      const word = tokens[k].text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      rounds.push({ passageId: p.id, kind, prompt: `Find the word “${word.toLowerCase()}”`, answer: word, span: [k, k], words: tokens.length, parMs: parMs(tokens.length, kind) });
    }
  }
  return rounds;
}

// ---------- scoring of a round ----------

export const FIND_POINTS = 50;
export const MAX_BONUS = 50;
export const WRONG_PENALTY = 15;

/** Speed bonus: 50 for an instant find, 25 at par, 0 at twice par or slower. */
export function speedBonus(ms: number, par: number): number {
  return Math.max(0, Math.round(MAX_BONUS * (1 - ms / (2 * par))));
}

// ---------- game ----------

export interface RoundResult {
  found: boolean;
  ms: number;
  parMs: number;
  wrongTaps: number;
  bonus: number;
}

export interface TextHunterState {
  rounds: Round[];
  results: RoundResult[];
  /** Wrong words tapped in the current round (token indices). */
  wrong: number[];
}

export function createGame(settings: TextHunterSettings, rng: Rng = Math.random): TextHunterState {
  return { rounds: makeRounds(settings, rng), results: [], wrong: [] };
}

export const currentRound = (s: TextHunterState) => s.rounds[s.results.length];
export const isOver = (s: TextHunterState) => s.results.length >= s.rounds.length;
export const inSpan = (r: Round, i: number) => i >= r.span[0] && i <= r.span[1];

/**
 * A tap on token `i`, `ms` after the page showed. A word of the answer ends the round; any other
 * word is a wrong tap (tapping the same wrong word again doesn't count twice).
 */
export function tap(s: TextHunterState, i: number, ms: number): { state: TextHunterState; hit?: boolean; result?: RoundResult } {
  const r = currentRound(s);
  if (!r || !Number.isInteger(i) || i < 0 || i >= r.words) return { state: s };
  if (inSpan(r, i)) {
    const t = Math.max(0, Math.round(ms));
    const result: RoundResult = { found: true, ms: t, parMs: r.parMs, wrongTaps: s.wrong.length, bonus: speedBonus(t, r.parMs) };
    return { state: { ...s, results: [...s.results, result], wrong: [] }, hit: true, result };
  }
  if (s.wrong.includes(i)) return { state: s };
  return { state: { ...s, wrong: [...s.wrong, i] }, hit: false };
}

/** The time limit ran out. */
export function timeout(s: TextHunterState, ms: number): { state: TextHunterState; result?: RoundResult } {
  const r = currentRound(s);
  if (!r) return { state: s };
  const result: RoundResult = { found: false, ms: Math.round(ms), parMs: r.parMs, wrongTaps: s.wrong.length, bonus: 0 };
  return { state: { ...s, results: [...s.results, result], wrong: [] }, result };
}

export interface TextHunterSummary {
  rounds: number;
  finds: number;
  bonus: number;
  wrongTaps: number;
  /** Finds at or under par. */
  underPar: number;
  medianMs: number;
}

export function summarize(results: RoundResult[]): TextHunterSummary {
  const found = results.filter((r) => r.found);
  return {
    rounds: results.length,
    finds: found.length,
    bonus: found.reduce((s, r) => s + r.bonus, 0),
    wrongTaps: results.reduce((s, r) => s + r.wrongTaps, 0),
    underPar: found.filter((r) => r.ms <= r.parMs).length,
    medianMs: Math.round(median(found.map((r) => r.ms))),
  };
}
