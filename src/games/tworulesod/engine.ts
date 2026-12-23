import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { arrangeFlags, STREAK_STEP, type Response } from '../tworules/engine';
import { DECK } from './settings';

export { currentStreak, STREAK_STEP, type Response, type TrialResult } from '../tworules/engine';

/** The four quadrants, each with its own yes / no question. */
export type Quadrant = 'tl' | 'tr' | 'bl' | 'br';
export const QUADRANTS: readonly Quadrant[] = ['tl', 'tr', 'bl', 'br'];

export const RULES: Record<Quadrant, { question: string; short: string }> = {
  tl: { question: 'Number even?', short: 'even' },
  tr: { question: 'Letter a vowel?', short: 'vowel' },
  bl: { question: 'Number greater than 5?', short: '> 5' },
  br: { question: 'Capital letter?', short: 'capital' },
};

/**
 * Letters whose capital and small forms look clearly different, so the case question is about
 * shape, not size. No I or O (they look like 1 and 0).
 */
export const VOWELS = ['A', 'E'] as const;
export const CONSONANTS = ['B', 'D', 'G', 'H', 'R'] as const;
/** 2–9: even and "greater than 5" are each yes for half of them, independently. */
export const NUMBERS = [2, 3, 4, 5, 6, 7, 8, 9] as const;
/** Share of cards that land in a different quadrant from the one before. */
export const SWITCH_SHARE = 0.6;

export interface Trial {
  quadrant: Quadrant;
  /** As shown: capital or small. */
  letter: string;
  number: number;
  answer: boolean;
  /** In another quadrant from the card before. False for the first card. */
  switched: boolean;
  /** The previous card's question would have given the same answer. False for the first card and repeats. */
  sameAsPrevRule: boolean;
}

export interface OverdriveState {
  trials: Trial[];
  responses: Response[];
}

export const isVowel = (l: string) => (VOWELS as readonly string[]).includes(l.toUpperCase());
export const isCapital = (l: string) => l === l.toUpperCase();

export function answerFor(q: Quadrant, letter: string, number: number): boolean {
  switch (q) {
    case 'tl':
      return number % 2 === 0;
    case 'tr':
      return isVowel(letter);
    case 'bl':
      return number > 5;
    case 'br':
      return isCapital(letter);
  }
}

/**
 * `count` cards. About {@link SWITCH_SHARE} move to another quadrant (any of the three, at random),
 * arranged with Two Rules' run cap. Letter and number are drawn so that every question is yes half
 * the time, independent of the others.
 */
export function buildTrials(count: number, rng: Rng = Math.random): Trial[] {
  const steps = Math.max(0, count - 1);
  const flags = arrangeFlags(steps, Math.round(steps * SWITCH_SHARE), rng);
  let q: Quadrant = QUADRANTS[randomInt(4, rng)];
  const pick = <T,>(xs: readonly T[]) => xs[randomInt(xs.length, rng)];
  const out: Trial[] = [];
  for (let i = 0; i < count; i++) {
    const switched = i > 0 && flags[i - 1];
    const prevQ = q;
    if (switched) {
      const others = QUADRANTS.filter((x) => x !== q);
      q = others[randomInt(others.length, rng)];
    }
    const base = rng() < 0.5 ? pick(VOWELS) : pick(CONSONANTS);
    const letter = rng() < 0.5 ? base : base.toLowerCase();
    const number = pick(NUMBERS);
    const answer = answerFor(q, letter, number);
    out.push({ quadrant: q, letter, number, answer, switched, sameAsPrevRule: switched && answerFor(prevQ, letter, number) === answer });
  }
  return out;
}

export function createGame(rng: Rng = Math.random): OverdriveState {
  return { trials: buildTrials(DECK, rng), responses: [] };
}

export const currentTrial = (s: OverdriveState): Trial | undefined => s.trials[s.responses.length];

function record(state: OverdriveState, response: Response) {
  return { state: { ...state, responses: [...state.responses, response] }, response };
}

export function answer(state: OverdriveState, said: boolean, rtMs: number) {
  const t = currentTrial(state)!;
  return record(state, { result: said === t.answer ? 'correct' : 'wrong', said, rtMs: Math.max(0, Math.round(rtMs)) });
}

export function timeout(state: OverdriveState) {
  return record(state, { result: 'miss', said: null, rtMs: null });
}

export interface OverdriveSummary {
  answered: number;
  correct: number;
  wrong: number;
  misses: number;
  accuracy: number;
  medianRtMs: number;
  switchRtMs: number;
  repeatRtMs: number;
  switchCostMs: number;
  /** Right answers out of cards, per quadrant. */
  byQuadrant: Record<Quadrant, { right: number; total: number }>;
  bestStreak: number;
  streakBonuses: number;
}

export function summarize(state: OverdriveState): OverdriveSummary {
  const pairs = state.responses.map((r, i) => ({ r, t: state.trials[i], i }));
  const ok = (xs: typeof pairs) => xs.filter(({ r }) => r.result === 'correct');
  const rt = (xs: typeof pairs) => Math.round(median(ok(xs).map(({ r }) => r.rtMs ?? 0)));
  const sw = pairs.filter(({ t, i }) => i > 0 && t.switched);
  const rep = pairs.filter(({ t, i }) => i > 0 && !t.switched);
  const swRt = rt(sw);
  const repRt = rt(rep);
  const byQuadrant = Object.fromEntries(QUADRANTS.map((q) => [q, { right: 0, total: 0 }])) as OverdriveSummary['byQuadrant'];
  let best = 0;
  let run = 0;
  let bonuses = 0;
  for (const { r, t } of pairs) {
    byQuadrant[t.quadrant].total++;
    if (r.result === 'correct') byQuadrant[t.quadrant].right++;
    run = r.result === 'correct' ? run + 1 : 0;
    if (run > 0 && run % STREAK_STEP === 0) bonuses++;
    best = Math.max(best, run);
  }
  const correct = ok(pairs).length;
  return {
    answered: pairs.length,
    correct,
    wrong: pairs.filter(({ r }) => r.result === 'wrong').length,
    misses: pairs.filter(({ r }) => r.result === 'miss').length,
    accuracy: pairs.length ? round((correct / pairs.length) * 100) : 0,
    medianRtMs: rt(pairs),
    switchRtMs: swRt,
    repeatRtMs: repRt,
    switchCostMs: swRt && repRt ? swRt - repRt : 0,
    byQuadrant,
    bestStreak: best,
    streakBonuses: bonuses,
  };
}

/** "g7 top left" for the log. */
const QUADRANT_NAME: Record<Quadrant, string> = { tl: 'top left', tr: 'top right', bl: 'bottom left', br: 'bottom right' };
export const quadrantName = (q: Quadrant) => QUADRANT_NAME[q];
export const cardText = (t: Pick<Trial, 'letter' | 'number' | 'quadrant'>) => `${t.letter}${t.number} ${QUADRANT_NAME[t.quadrant]}`;
