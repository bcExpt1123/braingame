import { mean, median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { GAP_MAX_MS, GAP_MIN_MS, type DirectionCount, type FlockSettings } from './settings';

export type Dir = 'left' | 'right' | 'up' | 'down';

export const DIRS: readonly Dir[] = ['left', 'right', 'up', 'down'];
export const OPPOSITE: Record<Dir, Dir> = { left: 'right', right: 'left', up: 'down', down: 'up' };
export const ARROW: Record<Dir, string> = { left: '←', right: '→', up: '↑', down: '↓' };

/** Arrows in the group: the middle one plus two on each side. */
export const FLOCK_SIZE = 5;
export const MIDDLE = Math.floor(FLOCK_SIZE / 2);

const DIR_SETS: Record<DirectionCount, readonly Dir[]> = { 2: DIRS.slice(0, 2), 4: DIRS };
/** The directions in play; the same array every call, so it is safe as a hook dependency. */
export const dirsFor = (n: DirectionCount): readonly Dir[] => DIR_SETS[n] ?? DIR_SETS[2];

export interface Trial {
  /** Where the middle arrow points: the answer. */
  target: Dir;
  /** Where the outer arrows point. */
  flanker: Dir;
  congruent: boolean;
  /** Which way the group drifts, or null when it stays still. */
  drift: Dir | null;
  /** Blank gap before the trial, ms. */
  gapMs: number;
}

export type TrialResult = 'correct' | 'wrong' | 'miss';

export interface Response {
  result: TrialResult;
  answer: Dir | null;
  /** Time from the arrows appearing to the answer; null when the time ran out. */
  rtMs: number | null;
}

export interface FlockState {
  trials: Trial[];
  responses: Response[];
}

/**
 * Exactly round(trials × incongruent%) incongruent trials, in random order, never more than 4 of
 * one kind in a row. Incongruent outer arrows point the opposite way with 2 directions, any other
 * way with 4. When moving, each trial drifts in a random direction, independent of the answer.
 */
export function buildTrials(settings: FlockSettings, rng: Rng = Math.random): Trial[] {
  const dirs = dirsFor(settings.directions);
  const incongruent = Math.round((settings.trials * settings.incongruentPct) / 100);
  let flags: boolean[];
  do {
    flags = shuffle(
      Array.from({ length: settings.trials }, (_, i) => i < incongruent),
      rng,
    );
  } while (hasRun(flags, 5));
  return flags.map((inc) => {
    const target = dirs[randomInt(dirs.length, rng)];
    const others = dirs.filter((d) => d !== target);
    const flanker = !inc ? target : dirs.length === 2 ? OPPOSITE[target] : others[randomInt(others.length, rng)];
    return {
      target,
      flanker,
      congruent: !inc,
      drift: settings.motion === 'moving' ? DIRS[randomInt(DIRS.length, rng)] : null,
      gapMs: GAP_MIN_MS + randomInt(GAP_MAX_MS - GAP_MIN_MS + 1, rng),
    };
  });
}

/** True when some value repeats `length` or more times in a row. */
function hasRun(flags: readonly boolean[], length: number): boolean {
  let run = 0;
  for (let i = 0; i < flags.length; i++) {
    run = i > 0 && flags[i] === flags[i - 1] ? run + 1 : 1;
    if (run >= length) return true;
  }
  return false;
}

export function createGame(settings: FlockSettings, rng: Rng = Math.random): FlockState {
  return { trials: buildTrials(settings, rng), responses: [] };
}

export function currentTrial(state: FlockState): Trial | undefined {
  return state.trials[state.responses.length];
}

export function isDone(state: FlockState): boolean {
  return state.responses.length >= state.trials.length;
}

function record(state: FlockState, response: Response) {
  const next = { ...state, responses: [...state.responses, response] };
  return { state: next, response, done: isDone(next) };
}

/** An answer while the arrows are up. Either way it ends the trial. */
export function answer(state: FlockState, dir: Dir, rtMs: number) {
  const trial = currentTrial(state);
  if (!trial) return { state, response: undefined, done: true };
  return record(state, { result: dir === trial.target ? 'correct' : 'wrong', answer: dir, rtMs: Math.max(0, Math.round(rtMs)) });
}

/** Time ran out with no answer. */
export function timeout(state: FlockState) {
  if (!currentTrial(state)) return { state, response: undefined, done: true };
  return record(state, { result: 'miss', answer: null, rtMs: null });
}

export interface FlockSummary {
  correct: number;
  wrong: number;
  misses: number;
  /** Percent of trials answered correctly. */
  accuracy: number;
  /** Median time of correct answers, ms. */
  medianRtMs: number;
  meanRtMs: number;
  /** Median time of correct answers when the outer arrows agree / disagree, ms (0 if none). */
  congruentRtMs: number;
  incongruentRtMs: number;
  /** How much slower you are when the arrows disagree: the flanker cost, ms (0 without both kinds). */
  interferenceMs: number;
  /** Percent correct on each kind of trial. */
  congruentAccuracy: number;
  incongruentAccuracy: number;
}

export function summarize(state: FlockState): FlockSummary {
  const pairs = state.responses.map((r, i) => ({ r, t: state.trials[i] }));
  const correctOf = (congruent?: boolean) => pairs.filter(({ r, t }) => r.result === 'correct' && (congruent == null || t.congruent === congruent));
  const rts = (congruent?: boolean) => correctOf(congruent).map(({ r }) => r.rtMs ?? 0);
  const pct = (part: number, whole: number) => (whole ? round((part / whole) * 100) : 0);
  const kind = (congruent: boolean) => pairs.filter(({ t }) => t.congruent === congruent).length;
  const correct = correctOf().length;
  const cRt = Math.round(median(rts(true)));
  const iRt = Math.round(median(rts(false)));
  return {
    correct,
    wrong: state.responses.filter((r) => r.result === 'wrong').length,
    misses: state.responses.filter((r) => r.result === 'miss').length,
    accuracy: pct(correct, state.responses.length),
    medianRtMs: Math.round(median(rts())),
    meanRtMs: Math.round(mean(rts())),
    congruentRtMs: cRt,
    incongruentRtMs: iRt,
    interferenceMs: cRt && iRt ? iRt - cRt : 0,
    congruentAccuracy: pct(correctOf(true).length, kind(true)),
    incongruentAccuracy: pct(correctOf(false).length, kind(false)),
  };
}

/** "→→←→→" for the log. */
export function flockText(t: Pick<Trial, 'target' | 'flanker'>): string {
  return Array.from({ length: FLOCK_SIZE }, (_, i) => ARROW[i === MIDDLE ? t.target : t.flanker]).join('');
}
