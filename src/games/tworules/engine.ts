import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { isTimed, lengthOf, TIMED_DECK, type TwoRulesSettings } from './settings';

/** Top half: is the number even? Bottom half: is the letter a vowel? */
export type Half = 'top' | 'bottom';

/** No O or I: they look like 0 and 1. */
export const VOWELS = ['A', 'E', 'U'] as const;
export const CONSONANTS = ['G', 'K', 'M', 'R'] as const;
export const EVENS = [2, 4, 6, 8] as const;
export const ODDS = [3, 5, 7, 9] as const;

/** A streak bonus is earned every time the streak reaches a multiple of this. */
export const STREAK_STEP = 5;
/**
 * Never more than this many switches (or repeats) in a row. Only a guard against freak streaks:
 * a tighter cap makes the next switch predictable (with 4, at 75% switches a repeat was followed by
 * a switch 95% of the time, against 67% after a switch, and the first card switched 90% of the time).
 */
export const MAX_RUN = 8;

export interface Trial {
  half: Half;
  letter: string;
  number: number;
  /** The right answer to the question for this half. */
  answer: boolean;
  /** The card is in the other half from the one before: the rule changed. False for the first card. */
  switched: boolean;
  /** Both questions have the same answer, so using the wrong rule would still be right. */
  congruent: boolean;
}

export type TrialResult = 'correct' | 'wrong' | 'miss';

export interface Response {
  result: TrialResult;
  said: boolean | null;
  /** Time from the card appearing to the answer; null when time ran out. */
  rtMs: number | null;
}

export interface TwoRulesState {
  trials: Trial[];
  responses: Response[];
  /** False for a timed round: then the deck is just more cards than anyone can answer. */
  fixedLength: boolean;
}

export const isEven = (n: number) => n % 2 === 0;
export const isVowel = (l: string) => (VOWELS as readonly string[]).includes(l);

/** The answer a card's half asks for. */
export function answerFor(half: Half, letter: string, number: number): boolean {
  return half === 'top' ? isEven(number) : isVowel(letter);
}

export function hasRun(flags: readonly boolean[], length: number): boolean {
  let run = 0;
  for (let i = 0; i < flags.length; i++) {
    run = i > 0 && flags[i] === flags[i - 1] ? run + 1 : 1;
    if (run >= length) return true;
  }
  return false;
}

/** Length of the run of equal values that contains index i. */
function runAt(flags: readonly boolean[], i: number): number {
  let lo = i;
  let hi = i;
  while (lo > 0 && flags[lo - 1] === flags[i]) lo--;
  while (hi < flags.length - 1 && flags[hi + 1] === flags[i]) hi++;
  return hi - lo + 1;
}

/**
 * `steps` flags with exactly `trueCount` true, in random order, never more than {@link MAX_RUN} of
 * one value in a row. A plain shuffle (so each step is as unpredictable as possible), then any run
 * over the cap is broken by swapping one of its flags with a random flag of the other value
 * elsewhere that doesn't make a new long run. Rejecting whole shuffles instead almost never
 * succeeds for the 300-card timed deck at 25% or 75%.
 */
export function arrangeFlags(steps: number, trueCount: number, rng: Rng = Math.random): boolean[] {
  const flags = shuffle(
    Array.from({ length: steps }, (_, i) => i < trueCount),
    rng,
  );
  for (let guard = 0; guard < steps * 20; guard++) {
    // The first flag that ends a run over the cap.
    let p = -1;
    for (let i = 0, run = 0; i < steps; i++) {
      run = i > 0 && flags[i] === flags[i - 1] ? run + 1 : 1;
      if (run > MAX_RUN) {
        // Pick a random flag inside the long run, so the fix doesn't always land at its end.
        p = i - randomInt(MAX_RUN + 1, rng);
        break;
      }
    }
    if (p < 0) return flags;
    const others = flags.map((f, j) => (f !== flags[p] ? j : -1)).filter((j) => j >= 0);
    // Can't be done (e.g. 9 of one value and none of the other): give up and keep the shuffle.
    if (others.length === 0) return flags;
    for (const j of shuffle(others, rng)) {
      [flags[p], flags[j]] = [flags[j], flags[p]];
      if (runAt(flags, p) <= MAX_RUN && runAt(flags, j) <= MAX_RUN) break;
      [flags[p], flags[j]] = [flags[j], flags[p]];
    }
  }
  return flags;
}

/**
 * `count` cards. Exactly round((count − 1) × switch%) of them switch halves, in random order with
 * no more than {@link MAX_RUN} switches or repeats in a row. Letters and numbers are drawn so that
 * each answer is yes half the time, independent of the other question.
 */
export function buildTrials(count: number, switchPct: number, rng: Rng = Math.random): Trial[] {
  const steps = Math.max(0, count - 1);
  const switches = Math.round((steps * switchPct) / 100);
  const flags = arrangeFlags(steps, switches, rng);
  let half: Half = rng() < 0.5 ? 'top' : 'bottom';
  const pick = <T,>(xs: readonly T[]) => xs[randomInt(xs.length, rng)];
  return Array.from({ length: count }, (_, i) => {
    const switched = i > 0 && flags[i - 1];
    if (switched) half = half === 'top' ? 'bottom' : 'top';
    const letter = rng() < 0.5 ? pick(VOWELS) : pick(CONSONANTS);
    const number = rng() < 0.5 ? pick(EVENS) : pick(ODDS);
    return { half, letter, number, answer: answerFor(half, letter, number), switched, congruent: isEven(number) === isVowel(letter) };
  });
}

export function createGame(settings: TwoRulesSettings, rng: Rng = Math.random): TwoRulesState {
  const timed = isTimed(settings);
  return { trials: buildTrials(timed ? TIMED_DECK : lengthOf(settings.length).trials, settings.switchPct, rng), responses: [], fixedLength: !timed };
}

export function currentTrial(state: TwoRulesState): Trial | undefined {
  return state.trials[state.responses.length];
}

export function isDone(state: TwoRulesState): boolean {
  return state.responses.length >= state.trials.length;
}

function record(state: TwoRulesState, response: Response) {
  const next = { ...state, responses: [...state.responses, response] };
  return { state: next, response, done: isDone(next) };
}

/** Yes or no to the card on screen. Either way it ends the trial. */
export function answer(state: TwoRulesState, said: boolean, rtMs: number) {
  const trial = currentTrial(state);
  if (!trial) return { state, response: undefined, done: true };
  return record(state, { result: said === trial.answer ? 'correct' : 'wrong', said, rtMs: Math.max(0, Math.round(rtMs)) });
}

/** Time ran out with no answer. */
export function timeout(state: TwoRulesState) {
  if (!currentTrial(state)) return { state, response: undefined, done: true };
  return record(state, { result: 'miss', said: null, rtMs: null });
}

/** Right answers in a row at the end. */
export function currentStreak(responses: readonly Response[]): number {
  let n = 0;
  for (let i = responses.length - 1; i >= 0 && responses[i].result === 'correct'; i--) n++;
  return n;
}

export interface TwoRulesSummary {
  answered: number;
  correct: number;
  wrong: number;
  misses: number;
  accuracy: number;
  /** Median time of right answers, ms (0 if none). */
  medianRtMs: number;
  /** Median time of right answers just after the rule changed / when it stayed the same, ms (0 if none). */
  switchRtMs: number;
  repeatRtMs: number;
  /** How much slower you are right after a switch: the switch cost, ms (0 without both kinds). */
  switchCostMs: number;
  switchAccuracy: number;
  repeatAccuracy: number;
  bestStreak: number;
  /** Times a streak reached 5, 10, 15 … in a row. */
  streakBonuses: number;
}

/** The first card has nothing to switch from, so it counts towards neither switch nor repeat figures. */
export function summarize(state: TwoRulesState): TwoRulesSummary {
  const pairs = state.responses.map((r, i) => ({ r, t: state.trials[i], i }));
  const pct = (part: number, whole: number) => (whole ? round((part / whole) * 100) : 0);
  const ofKind = (switched: boolean) => pairs.filter(({ t, i }) => i > 0 && t.switched === switched);
  const rts = (xs: typeof pairs) => xs.filter(({ r }) => r.result === 'correct').map(({ r }) => r.rtMs ?? 0);
  const right = (xs: typeof pairs) => xs.filter(({ r }) => r.result === 'correct').length;
  const sw = ofKind(true);
  const rep = ofKind(false);
  const swRt = Math.round(median(rts(sw)));
  const repRt = Math.round(median(rts(rep)));
  let best = 0;
  let run = 0;
  let bonuses = 0;
  for (const { r } of pairs) {
    run = r.result === 'correct' ? run + 1 : 0;
    if (run > 0 && run % STREAK_STEP === 0) bonuses++;
    best = Math.max(best, run);
  }
  const correct = right(pairs);
  return {
    answered: pairs.length,
    correct,
    wrong: pairs.filter(({ r }) => r.result === 'wrong').length,
    misses: pairs.filter(({ r }) => r.result === 'miss').length,
    accuracy: pct(correct, pairs.length),
    medianRtMs: Math.round(median(rts(pairs))),
    switchRtMs: swRt,
    repeatRtMs: repRt,
    switchCostMs: swRt && repRt ? swRt - repRt : 0,
    switchAccuracy: pct(right(sw), sw.length),
    repeatAccuracy: pct(right(rep), rep.length),
    bestStreak: best,
    streakBonuses: bonuses,
  };
}

/** "G7 top" for the log. */
export function cardText(t: Pick<Trial, 'letter' | 'number' | 'half'>): string {
  return `${t.letter}${t.number} ${t.half}`;
}
