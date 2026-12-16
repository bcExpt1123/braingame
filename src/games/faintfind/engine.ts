import { shuffle, type Rng } from '../../core/utils/random';
import type { FaintFindSettings } from './settings';

/*
 * Each trial: a faint striped patch fades in and out at one of four spots on a grey field; tap
 * where it was. The contrast follows a 2-down / 1-up staircase: two right answers in a row make the
 * next patch fainter, each miss makes it stronger. That settles where you are right about 71% of
 * the time. The game ends after a set number of reversals (the staircase turning from going down to
 * going up, or back), and the threshold is the geometric mean of the contrasts at the reversals.
 */

export type Spot = 'up' | 'left' | 'right' | 'down';
export const SPOTS: Spot[] = ['up', 'left', 'right', 'down'];
/** Stripe angles, degrees; one is picked per trial so the patch doesn't always look the same. */
export const ORIENTATIONS = [0, 45, 90, 135] as const;

/** Contrast (Michelson, %) of the first patch, and the limits. 50% is kept as the top so the stripes are never harsh. */
export const START_CONTRAST = 25;
export const MIN_CONTRAST = 0.2;
export const MAX_CONTRAST = 50;
/** Contrast is multiplied or divided by this per step: big steps until the second reversal, then small ones. */
export const BIG_STEP = Math.SQRT2;
export const SMALL_STEP = 2 ** 0.25;
/** Reversals left out of the threshold, while the staircase is still finding its level. */
export const DROPPED_REVERSALS = 2;
/** The game also stops after this many trials per reversal asked for, in case the staircase never settles. */
export const TRIALS_PER_REVERSAL = 10;

/** Eyes on the dot for 0.7 s plus up to 0.6 s, so the patch can't be timed. */
export const FIXATION_MIN_MS = 700;
export const FIXATION_SPREAD_MS = 600;
/** No answer this long after the patch starts to appear is a miss. */
export const RESPONSE_LIMIT_MS = 4000;

export interface Trial {
  spot: Spot;
  orientation: number;
  /** Where the stripes start, 0–1 of a cycle. */
  phase: number;
  fixationMs: number;
}

export type Result = 'correct' | 'wrong' | 'timeout';

export interface TrialRecord {
  contrast: number;
  spot: Spot;
  answer: Spot | null;
  result: Result;
  /** Patch onset → answer, ms; null for a timeout. */
  rtMs: number | null;
  /** True when this trial turned the staircase around. */
  reversal: boolean;
}

export interface FaintFindState {
  trials: Trial[];
  records: TrialRecord[];
  /** Contrast of the next patch, %. */
  contrast: number;
  /** Right answers in a row since the last step. */
  streak: number;
  /** Direction of the last step: −1 fainter, +1 stronger, 0 none yet. */
  lastDir: -1 | 0 | 1;
  /** Contrast at each reversal, in order. */
  reversals: number[];
  /** Reversals that end the game. */
  target: number;
}

export function randomFixation(rng: Rng = Math.random): number {
  return Math.round(FIXATION_MIN_MS + rng() * FIXATION_SPREAD_MS);
}

function randomTrial(spot: Spot, rng: Rng): Trial {
  return { spot, orientation: ORIENTATIONS[Math.floor(rng() * ORIENTATIONS.length)], phase: rng(), fixationMs: randomFixation(rng) };
}

/** Spots come in shuffled blocks of four, so each one comes up equally often and no spot runs on for long. */
export function buildTrials(count: number, rng: Rng = Math.random): Trial[] {
  const trials: Trial[] = [];
  while (trials.length < count) for (const spot of shuffle(SPOTS, rng)) trials.push(randomTrial(spot, rng));
  return trials.slice(0, count);
}

export function createGame(settings: FaintFindSettings, rng: Rng = Math.random): FaintFindState {
  return {
    trials: buildTrials(settings.reversals * TRIALS_PER_REVERSAL, rng),
    records: [],
    contrast: START_CONTRAST,
    streak: 0,
    lastDir: 0,
    reversals: [],
    target: settings.reversals,
  };
}

export function currentTrial(state: FaintFindState): Trial | undefined {
  return isDone(state) ? undefined : state.trials[state.records.length];
}

export function isDone(state: FaintFindState): boolean {
  return state.reversals.length >= state.target || state.records.length >= state.trials.length;
}

export const roundContrast = (c: number) => Math.round(Math.min(MAX_CONTRAST, Math.max(MIN_CONTRAST, c)) * 100) / 100;

function record(state: FaintFindState, answer: Spot | null, rtMs: number | null) {
  const trial = currentTrial(state);
  if (!trial) throw new Error('No trial in progress');
  const result: Result = answer == null ? 'timeout' : answer === trial.spot ? 'correct' : 'wrong';
  let streak = state.streak;
  let dir: -1 | 0 | 1 = 0;
  if (result === 'correct') {
    streak += 1;
    if (streak >= 2) {
      dir = -1;
      streak = 0;
    }
  } else {
    streak = 0;
    dir = 1;
  }
  const reversal = dir !== 0 && state.lastDir !== 0 && dir !== state.lastDir;
  const reversals = reversal ? [...state.reversals, state.contrast] : state.reversals;
  const step = reversals.length < DROPPED_REVERSALS ? BIG_STEP : SMALL_STEP;
  const contrast = dir === 0 ? state.contrast : roundContrast(dir < 0 ? state.contrast / step : state.contrast * step);
  const rec: TrialRecord = { contrast: state.contrast, spot: trial.spot, answer, result, rtMs: rtMs == null ? null : Math.max(0, Math.round(rtMs)), reversal };
  const next: FaintFindState = {
    ...state,
    records: [...state.records, rec],
    contrast,
    streak,
    lastDir: dir === 0 ? state.lastDir : dir,
    reversals,
  };
  return { state: next, record: rec, done: isDone(next) };
}

/** An answer `rtMs` after the patch started to appear. */
export function answer(state: FaintFindState, spot: Spot, rtMs: number) {
  return record(state, spot, rtMs);
}

/** No answer within RESPONSE_LIMIT_MS: counts as a miss. */
export function timeout(state: FaintFindState) {
  return record(state, null, null);
}

/** Gives the current trial a fresh wait and look, so a replay after a pause can't be timed. */
export function rerollTrial(state: FaintFindState, rng: Rng = Math.random): FaintFindState {
  const i = state.records.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = randomTrial(trials[i].spot, rng);
  return { ...state, trials };
}

const geoMean = (xs: readonly number[]) => Math.exp(xs.reduce((a, x) => a + Math.log(x), 0) / xs.length);

/**
 * The contrast threshold, %: the geometric mean of the reversal contrasts after the first two (all of
 * them when there are fewer than four). With no reversal at all, the last six contrasts stand in.
 * Null before any answer.
 */
export function threshold(state: FaintFindState): number | null {
  const r = state.reversals;
  if (r.length) return roundContrast(geoMean(r.length >= DROPPED_REVERSALS + 2 ? r.slice(DROPPED_REVERSALS) : r));
  if (!state.records.length) return null;
  return roundContrast(geoMean(state.records.slice(-6).map((x) => x.contrast)));
}

export interface FaintFindSummary {
  trials: number;
  correct: number;
  accuracy: number;
  reversals: number;
  thresholdPct: number | null;
  /** Faintest contrast answered right, % (null if none). */
  faintestPct: number | null;
}

export function summarize(state: FaintFindState): FaintFindSummary {
  const right = state.records.filter((r) => r.result === 'correct');
  return {
    trials: state.records.length,
    correct: right.length,
    accuracy: state.records.length ? Math.round((right.length / state.records.length) * 100) : 0,
    reversals: state.reversals.length,
    thresholdPct: threshold(state),
    faintestPct: right.length ? Math.min(...right.map((r) => r.contrast)) : null,
  };
}

/** Contrast as text: one decimal under 10%, none above. */
export function pct(c: number): string {
  return `${c < 10 ? c.toFixed(c < 1 ? 2 : 1) : Math.round(c)}%`;
}

/* ---------- drawing ---------- */

/** The field's grey, as an sRGB level (0–255). The patch averages out to exactly this. */
export const BASE_GREY = 150;

export const srgbToLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const linearToSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

const BASE_LUM = srgbToLinear(BASE_GREY / 255);

/**
 * The sRGB level (0–255, not rounded) for a point of the patch: the field's luminance times
 * 1 + contrast × `amount`, where `amount` (−1…1) is the stripe wave times the fade-out at the edge
 * and the fade in time. Rounding it with random dither keeps contrasts below one 8-bit step visible
 * on average, instead of rounding them away.
 */
export function levelAt(contrastPct: number, amount: number): number {
  return linearToSrgb(BASE_LUM * (1 + (contrastPct / 100) * amount)) * 255;
}

/** How strong the patch is `t` ms after it starts to appear: a smooth rise, a plateau and a smooth fall (no hard on or off). */
export function fadeAt(t: number, flashMs: number): number {
  if (t <= 0 || t >= flashMs) return 0;
  const ramp = Math.min(120, flashMs / 4);
  const edge = Math.min(t, flashMs - t);
  return edge >= ramp ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * edge) / ramp);
}
