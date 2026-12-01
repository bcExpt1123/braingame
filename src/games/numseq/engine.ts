import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { NumSeqSettings, PatternSet } from './settings';

export type PatternKind = 'arithmetic' | 'geometric' | 'interleaved' | 'growing' | 'sum' | 'squares' | 'alternating';

export const PATTERN_POOLS: Record<PatternSet, PatternKind[]> = {
  basic: ['arithmetic', 'geometric', 'interleaved'],
  all: ['arithmetic', 'geometric', 'interleaved', 'growing', 'sum', 'squares', 'alternating'],
};

export const KIND_LABEL: Record<PatternKind, string> = {
  arithmetic: 'same step',
  geometric: 'multiply',
  interleaved: 'two sequences',
  growing: 'growing step',
  sum: 'sum of two before',
  squares: 'squares',
  alternating: 'alternating',
};

export const MAX_LEVEL = 4;
/** Every term and answer stays a whole number in this range, so the keypad needs no minus sign. */
export const MAX_VALUE = 9999;

export interface Puzzle {
  kind: PatternKind;
  level: number;
  terms: number[];
  answer: number;
  /** Plain-language rule, shown after the answer. */
  rule: string;
}

export interface Answer {
  given: number;
  correct: boolean;
  rtMs: number;
}

export interface NumSeqState {
  puzzles: Puzzle[];
  answers: Answer[];
}

/** Random integer in [min, max]. */
const between = (min: number, max: number, rng: Rng) => min + randomInt(max - min + 1, rng);
const signed = (d: number) => (d >= 0 ? `+${d}` : `−${-d}`);

/** Builds one puzzle of the given kind. Bigger levels use bigger numbers and steps. */
export function makePuzzle(kind: PatternKind, level: number, rng: Rng = Math.random): Puzzle {
  const L = level;
  switch (kind) {
    case 'arithmetic': {
      const d = between(2, 3 + 3 * L, rng);
      const down = L >= 2 && rng() < 0.5;
      const a = down ? d * 6 + between(1, 10 * L, rng) : between(1, 10 * L, rng);
      const step = down ? -d : d;
      const seq = Array.from({ length: 6 }, (_, i) => a + step * i);
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: `${signed(step)} each time` };
    }
    case 'geometric': {
      const r = L >= 3 && rng() < 0.4 ? 4 : between(2, 3, rng);
      const a = between(1, r === 4 ? 3 : 2 + L, rng);
      const seq = Array.from({ length: 6 }, (_, i) => a * r ** i);
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: `×${r} each time` };
    }
    case 'interleaved': {
      const a = between(1, 9 + 5 * L, rng);
      const b = between(1, 9 + 5 * L, rng);
      const d1 = between(1, 2 + 2 * L, rng);
      let d2 = between(1, 2 + 2 * L, rng);
      if (d2 === d1) d2 = d1 + 1;
      // a, b, a+d1, b+d2, a+2d1, b+2d2 → next is a+3d1.
      const terms = [0, 1, 2, 3, 4, 5].map((i) => (i % 2 === 0 ? a + d1 * (i / 2) : b + d2 * ((i - 1) / 2)));
      return { kind, level, terms, answer: a + 3 * d1, rule: `two sequences woven together: ${signed(d1)} and ${signed(d2)}` };
    }
    case 'growing': {
      const a = between(1, 10 * L, rng);
      const d = between(1, 3 + L, rng);
      const k = between(1, L + 1, rng);
      const seq = [a];
      for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + d + k * (i - 1));
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: `the step grows by ${k} each time (${signed(d)}, ${signed(d + k)}, ${signed(d + 2 * k)}, …)` };
    }
    case 'sum': {
      const a = between(1, 2 + 2 * L, rng);
      const b = between(1, 2 + 2 * L, rng);
      const seq = [a, b];
      for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]);
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: 'each number is the sum of the two before it' };
    }
    case 'squares': {
      const s = between(1, 2 + 2 * L, rng);
      const c = L >= 2 ? between(0, 3 * L, rng) : 0;
      const seq = Array.from({ length: 6 }, (_, i) => (s + i) ** 2 + c);
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: c ? `square numbers plus ${c} (${s}² + ${c}, ${s + 1}² + ${c}, …)` : `square numbers (${s}², ${s + 1}², …)` };
    }
    case 'alternating': {
      const a = between(1, 5 + L, rng);
      const p = between(1, 3 + L, rng);
      const q = between(2, 3, rng);
      const seq = [a];
      for (let i = 1; i < 6; i++) seq.push(i % 2 === 1 ? seq[i - 1] + p : seq[i - 1] * q);
      return { kind, level, terms: seq.slice(0, 5), answer: seq[5], rule: `alternating ${signed(p)} and ×${q}` };
    }
  }
}

/** Level 1 for the first quarter of the puzzles, up to MAX_LEVEL for the last. */
export const levelFor = (index: number, count: number) => 1 + Math.min(MAX_LEVEL - 1, Math.floor((index * MAX_LEVEL) / count));

/** All puzzles for a game; the same kind never comes twice in a row. */
export function buildPuzzles(settings: NumSeqSettings, rng: Rng = Math.random): Puzzle[] {
  const pool = PATTERN_POOLS[settings.patterns];
  const out: Puzzle[] = [];
  for (let i = 0; i < settings.puzzles; i++) {
    let kind: PatternKind;
    do kind = pool[randomInt(pool.length, rng)];
    while (kind === out.at(-1)?.kind);
    out.push(makePuzzle(kind, levelFor(i, settings.puzzles), rng));
  }
  return out;
}

export function createGame(settings: NumSeqSettings, rng: Rng = Math.random): NumSeqState {
  return { puzzles: buildPuzzles(settings, rng), answers: [] };
}

export function currentPuzzle(state: NumSeqState): Puzzle | undefined {
  return state.puzzles[state.answers.length];
}

export function isDone(state: NumSeqState): boolean {
  return state.answers.length >= state.puzzles.length;
}

/** True when `typed` is exactly the answer, so it can be taken without pressing Enter. */
export function isSolved(state: NumSeqState, typed: string): boolean {
  const p = currentPuzzle(state);
  return !!p && typed !== '' && Number(typed) === p.answer;
}

export type SubmitOutcome = 'correct' | 'wrong' | 'done' | 'ignored';

/** Answers the current puzzle (right or wrong, each puzzle is answered once) and moves on. */
export function submit(state: NumSeqState, given: number, rtMs: number): { state: NumSeqState; outcome: SubmitOutcome; puzzle?: Puzzle; answer?: Answer } {
  const puzzle = currentPuzzle(state);
  if (!puzzle || !Number.isFinite(given)) return { state, outcome: 'ignored' };
  const answer: Answer = { given, correct: given === puzzle.answer, rtMs: Math.max(0, Math.round(rtMs)) };
  const next = { ...state, answers: [...state.answers, answer] };
  return { state: next, outcome: isDone(next) ? 'done' : answer.correct ? 'correct' : 'wrong', puzzle, answer };
}

export interface NumSeqSummary {
  answered: number;
  correct: number;
  errors: number;
  accuracy: number;
  /** Median time of right answers, ms. */
  medianRtMs: number;
  /** Σ level over right answers: what the score is built from. */
  levelSum: number;
  /** Right answers out of puzzles, per pattern kind that came up. */
  byKind: Partial<Record<PatternKind, { correct: number; total: number }>>;
}

export function summarize(state: NumSeqState): NumSeqSummary {
  const byKind: NumSeqSummary['byKind'] = {};
  let levelSum = 0;
  const rts: number[] = [];
  state.answers.forEach((a, i) => {
    const p = state.puzzles[i];
    const k = (byKind[p.kind] ??= { correct: 0, total: 0 });
    k.total++;
    if (a.correct) {
      k.correct++;
      levelSum += p.level;
      rts.push(a.rtMs);
    }
  });
  const correct = rts.length;
  return {
    answered: state.answers.length,
    correct,
    errors: state.answers.length - correct,
    accuracy: state.answers.length ? Math.round((correct / state.answers.length) * 100) : 0,
    medianRtMs: Math.round(median(rts)),
    levelSum,
    byKind,
  };
}
