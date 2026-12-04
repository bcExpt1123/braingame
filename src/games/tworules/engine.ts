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
/** Never more than this many switches (or repeats) in a row. */
export const MAX_RUN = 4;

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

/** `total` split into `parts` random sizes, each 1 … `max` (the caller makes sure that is possible). */
function splitInto(total: number, parts: number, max: number, rng: Rng): number[] {
  const sizes = Array.from({ length: parts }, () => 1);
  for (let left = total - parts; left > 0; left--) {
    const open = sizes.map((v, i) => (v < max ? i : -1)).filter((i) => i >= 0);
    sizes[open[randomInt(open.length, rng)]]++;
  }
  return sizes;
}

/**
 * `steps` flags with exactly `trueCount` true, in random order, never more than {@link MAX_RUN} of
 * one value in a row. Built as alternating runs: each value is split into runs of 1 … MAX_RUN
 * (a shuffle almost never passes the cap for long decks at 25% or 75%).
 */
export function arrangeFlags(steps: number, trueCount: number, rng: Rng = Math.random): boolean[] {
  const counts = { true: trueCount, false: steps - trueCount };
  const major = counts.true >= counts.false;
  const m = counts[String(major) as 'true' | 'false'];
  const k = steps - m;
  // Runs of the more common value: enough to keep each within the cap, but no more than the others can separate.
  const minRuns = Math.ceil(m / MAX_RUN);
  const maxRuns = Math.min(m, k + 1);
  if (steps === 0) return [];
  if (minRuns > maxRuns) {
    // Can't be done (e.g. 9 of one value and none of the other): fall back to a plain shuffle.
    return shuffle(
      Array.from({ length: steps }, (_, i) => i < trueCount),
      rng,
    );
  }
  const runsM = minRuns + randomInt(maxRuns - minRuns + 1, rng);
  // The other value's runs sit between (and maybe around) these: one fewer, the same, or one more.
  const options = [runsM - 1, runsM, runsM + 1].filter((r) => r >= Math.ceil(k / MAX_RUN) && r <= k && r >= 0);
  const runsK = options[randomInt(options.length, rng)];
  const sizesM = splitInto(m, runsM, MAX_RUN, rng);
  const sizesK = splitInto(k, runsK, MAX_RUN, rng);
  // Start with the value that has more runs; with the same number, either may start.
  const startMajor = runsM > runsK || (runsM === runsK && rng() < 0.5);
  const out: boolean[] = [];
  for (let i = 0; out.length < steps; i++) {
    const [first, second] = startMajor ? [sizesM, sizesK] : [sizesK, sizesM];
    const [v1, v2] = startMajor ? [major, !major] : [!major, major];
    if (i < first.length) for (let j = 0; j < first[i]; j++) out.push(v1);
    if (i < second.length) for (let j = 0; j < second[i]; j++) out.push(v2);
  }
  return out;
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
