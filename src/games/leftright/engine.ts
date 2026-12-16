import { mean, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { AngleMode, LeftRightSettings, ShapeKind } from './settings';

export type Side = 'left' | 'right';

/** Turns (in degrees, clockwise) a picture can be shown at. Upright is included: it is the easy case. */
export const ANGLE_STEPS: Record<AngleMode, readonly number[]> = {
  right: [0, 90, 180, 270],
  any: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330],
};

export interface Trial {
  shape: ShapeKind;
  /** The right answer. The art is drawn as a right one; a left one is its mirror image. */
  side: Side;
  /** Clockwise turn of the picture, degrees. */
  angle: number;
}

export interface Answer {
  shape: ShapeKind;
  choice: Side;
  side: Side;
  correct: boolean;
  /** Shortest turn away from upright, 0–180°. */
  angle: number;
  rtMs: number;
}

export interface LeftRightState {
  trials: Trial[];
  answers: Answer[];
}

export type AnswerOutcome = 'correct' | 'wrong' | 'done' | 'ignored';

/** Shortest turn away from upright, 0–180°. */
export function shortestAngle(deg: number): number {
  const a = ((deg % 360) + 360) % 360;
  return a > 180 ? 360 - a : a;
}

/** `count` items taken from `pool` as evenly as possible (each appears ⌊count/n⌋ or ⌈count/n⌉ times), shuffled. */
export function balanced<T>(pool: readonly T[], count: number, rng: Rng = Math.random): T[] {
  const extra = shuffle(pool, rng);
  const out: T[] = [];
  for (let i = 0; i < count; i++) out.push(i < count - (count % pool.length) ? pool[i % pool.length] : extra[i % pool.length]);
  return shuffle(out, rng);
}

/**
 * Builds the trial list. Exactly half the trials are left ones (rounded down), shapes come up equally
 * often, and angles are spread evenly. The same shape at the same angle is never shown twice in a row.
 */
export function buildTrials(settings: LeftRightSettings, rng: Rng = Math.random): Trial[] {
  const n = settings.trials;
  const sides = shuffle(
    Array.from({ length: n }, (_, i): Side => (i < Math.floor(n / 2) ? 'left' : 'right')),
    rng,
  );
  const shapes = balanced(settings.shapes, n, rng);
  const angles = balanced(ANGLE_STEPS[settings.angles], n, rng);
  const trials = sides.map((side, i) => ({ side, shape: shapes[i], angle: angles[i] }));
  // Swap away exact repeats of shape + angle in a row, by trading angles with a slot where neither ends up repeating.
  const same = (a: number, b: number) => a >= 0 && b < trials.length && trials[a].shape === trials[b].shape && trials[a].angle === trials[b].angle;
  const clash = (i: number) => same(i - 1, i) || same(i, i + 1);
  for (let i = 1; i < trials.length; i++) {
    if (!same(i - 1, i)) continue;
    for (let tries = 0; tries < 50; tries++) {
      const j = randomInt(trials.length, rng);
      if (j === i) continue;
      [trials[i].angle, trials[j].angle] = [trials[j].angle, trials[i].angle];
      if (!clash(i) && !clash(j)) break;
      [trials[i].angle, trials[j].angle] = [trials[j].angle, trials[i].angle];
    }
  }
  return trials;
}

export function createGame(settings: LeftRightSettings, rng: Rng = Math.random): LeftRightState {
  return { trials: buildTrials(settings, rng), answers: [] };
}

export function currentTrial(state: LeftRightState): Trial | undefined {
  return state.trials[state.answers.length];
}

export function isDone(state: LeftRightState): boolean {
  return state.answers.length >= state.trials.length;
}

/** Records an answer for the current trial and moves on; right or wrong, every trial is answered once. */
export function answer(
  state: LeftRightState,
  choice: Side,
  rtMs: number,
): { state: LeftRightState; outcome: AnswerOutcome; trial?: Trial; answer?: Answer } {
  const trial = currentTrial(state);
  if (!trial || (choice !== 'left' && choice !== 'right')) return { state, outcome: 'ignored' };
  const a: Answer = {
    shape: trial.shape,
    choice,
    side: trial.side,
    correct: choice === trial.side,
    angle: shortestAngle(trial.angle),
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  const next = { ...state, answers: [...state.answers, a] };
  const outcome: AnswerOutcome = isDone(next) ? 'done' : a.correct ? 'correct' : 'wrong';
  return { state: next, outcome, trial, answer: a };
}

export interface LeftRightSummary {
  answered: number;
  correct: number;
  errors: number;
  /** Percent of answered trials that were right. */
  accuracy: number;
  /** Mean reaction time of correct answers, ms. */
  meanRtMs: number;
  /** Mean time of correct answers to upright pictures (0°), or null when there were none. */
  uprightRtMs: number | null;
  /** Mean time of correct answers to upside-down pictures (180°), or null when there were none. */
  upsideDownRtMs: number | null;
  /** Percent right per shape that came up. */
  byShape: Partial<Record<ShapeKind, number>>;
}

const meanRt = (answers: readonly Answer[]) => (answers.length ? Math.round(mean(answers.map((a) => a.rtMs))) : null);

export function summarize(answers: readonly Answer[]): LeftRightSummary {
  const correct = answers.filter((a) => a.correct);
  const byShape: Partial<Record<ShapeKind, number>> = {};
  for (const a of answers) {
    if (byShape[a.shape] != null) continue;
    const mine = answers.filter((b) => b.shape === a.shape);
    byShape[a.shape] = round((mine.filter((b) => b.correct).length / mine.length) * 100);
  }
  return {
    answered: answers.length,
    correct: correct.length,
    errors: answers.length - correct.length,
    accuracy: answers.length ? round((correct.length / answers.length) * 100) : 0,
    meanRtMs: meanRt(correct) ?? 0,
    uprightRtMs: meanRt(correct.filter((a) => a.angle === 0)),
    upsideDownRtMs: meanRt(correct.filter((a) => a.angle === 180)),
    byShape,
  };
}
