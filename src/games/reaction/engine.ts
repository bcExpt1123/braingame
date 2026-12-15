import { mean, median } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import {
  ANTICIPATION_MS,
  FOREPERIOD_MAX_MS,
  FOREPERIOD_MEAN_EXTRA_MS,
  FOREPERIOD_MIN_MS,
  lightCount,
  type ReactionSettings,
} from './settings';

export interface Trial {
  /** Which light comes on, 0-based from the left (always 0 in simple mode). */
  light: number;
  /** Wait before the light comes on, ms. */
  foreperiodMs: number;
}

export type TrialResult = 'hit' | 'wrong' | 'miss';

export interface Response {
  result: TrialResult;
  /** Light on → press, ms; null for a miss. */
  rtMs: number | null;
  /** Light that was pressed; null for a miss. */
  pressed: number | null;
}

export interface ReactionState {
  lights: number;
  trials: Trial[];
  responses: Response[];
  /** Presses before the light came on (or too fast to be a reaction). The trial is replayed after each. */
  falseStarts: number;
}

/**
 * A random wait of 1 s plus an exponential extra (mean 1 s), capped at 4 s. An exponential wait has a
 * near-flat "it could come any moment now" feel, so waiting longer doesn't make the light more predictable
 * the way an even spread from 1 to 4 s would.
 */
export function randomForeperiod(rng: Rng = Math.random): number {
  const extra = -Math.log(1 - rng()) * FOREPERIOD_MEAN_EXTRA_MS;
  return Math.round(Math.min(FOREPERIOD_MAX_MS, FOREPERIOD_MIN_MS + extra));
}

/** Each light comes on equally often (as near as the trial count allows), in random order. */
export function buildTrials(settings: ReactionSettings, rng: Rng = Math.random): Trial[] {
  const n = lightCount(settings);
  const lights = shuffle(
    Array.from({ length: settings.trials }, (_, i) => i % n),
    rng,
  );
  // With an uneven count, which lights get the extra turn is random too.
  const offset = randomInt(n, rng);
  return lights.map((l) => ({ light: (l + offset) % n, foreperiodMs: randomForeperiod(rng) }));
}

export function createGame(settings: ReactionSettings, rng: Rng = Math.random): ReactionState {
  return { lights: lightCount(settings), trials: buildTrials(settings, rng), responses: [], falseStarts: 0 };
}

export function currentTrial(state: ReactionState): Trial | undefined {
  return state.trials[state.responses.length];
}

export function isDone(state: ReactionState): boolean {
  return state.responses.length >= state.trials.length;
}

/** Gives the current trial a fresh wait, so a replay (after a false start or a pause) can't be timed. */
export function rerollForeperiod(state: ReactionState, rng: Rng = Math.random): ReactionState {
  const i = state.responses.length;
  if (i >= state.trials.length) return state;
  const trials = state.trials.slice();
  trials[i] = { ...trials[i], foreperiodMs: randomForeperiod(rng) };
  return { ...state, trials };
}

/** A press before the light: counted, and the trial is replayed with a new wait. */
export function falseStart(state: ReactionState, rng: Rng = Math.random): ReactionState {
  if (isDone(state)) return state;
  return rerollForeperiod({ ...state, falseStarts: state.falseStarts + 1 }, rng);
}

export type PressOutcome =
  | { kind: 'false_start'; state: ReactionState }
  | { kind: 'response'; state: ReactionState; response: Response; done: boolean };

/** A press while the light is on. Under 100 ms is a guess, not a reaction: a false start. */
export function press(state: ReactionState, light: number, rtMs: number, rng: Rng = Math.random): PressOutcome {
  const trial = currentTrial(state);
  if (!trial) return { kind: 'false_start', state };
  if (rtMs < ANTICIPATION_MS) return { kind: 'false_start', state: falseStart(state, rng) };
  const response: Response = { result: light === trial.light ? 'hit' : 'wrong', rtMs: Math.round(rtMs), pressed: light };
  const next = { ...state, responses: [...state.responses, response] };
  return { kind: 'response', state: next, response, done: isDone(next) };
}

/** The light stayed on for the whole response window with no press. */
export function timeout(state: ReactionState) {
  if (!currentTrial(state)) return { state, response: undefined, done: true };
  const response: Response = { result: 'miss', rtMs: null, pressed: null };
  const next = { ...state, responses: [...state.responses, response] };
  return { state: next, response, done: isDone(next) };
}

export interface ReactionSummary {
  hits: number;
  wrong: number;
  misses: number;
  falseStarts: number;
  /** Percent of trials answered with the right light. */
  accuracy: number;
  /** Reaction times of hits, ms. 0 when there are none. */
  medianRtMs: number;
  meanRtMs: number;
  bestRtMs: number;
  /** Standard deviation of hit reaction times, ms: how steady you were. */
  spreadMs: number;
}

export function summarize(state: Pick<ReactionState, 'responses' | 'falseStarts'>): ReactionSummary {
  const count = (r: TrialResult) => state.responses.filter((x) => x.result === r).length;
  const rts = state.responses.filter((r) => r.result === 'hit').map((r) => r.rtMs ?? 0);
  const m = mean(rts);
  const sd = rts.length > 1 ? Math.sqrt(rts.reduce((a, v) => a + (v - m) ** 2, 0) / (rts.length - 1)) : 0;
  const hits = rts.length;
  return {
    hits,
    wrong: count('wrong'),
    misses: count('miss'),
    falseStarts: state.falseStarts,
    accuracy: state.responses.length ? Math.round((hits / state.responses.length) * 100) : 0,
    medianRtMs: Math.round(median(rts)),
    meanRtMs: Math.round(m),
    bestRtMs: hits ? Math.min(...rts) : 0,
    spreadMs: Math.round(sd),
  };
}
