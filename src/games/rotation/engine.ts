import { mean, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { AngleMode, RotationSettings } from './settings';

/** A square of a shape, in grid units. */
export type Cell = readonly [x: number, y: number];

export type Choice = 'same' | 'mirror';

/** Turns (in degrees) the right-hand shape can be given. 0 is left out so it is never a plain copy. */
export const ANGLE_STEPS: Record<AngleMode, readonly number[]> = {
  right: [90, 180, 270],
  any: [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330],
};

export interface Trial {
  cells: Cell[];
  /** How the left shape is turned, so shapes do not always sit upright. */
  baseAngle: number;
  /** Extra turn of the right shape relative to the left one, degrees. */
  angle: number;
  /** True when the right shape is a mirror image; the correct answer is then "mirror". */
  mirrored: boolean;
}

export interface Answer {
  choice: Choice;
  correct: boolean;
  mirrored: boolean;
  /** Shortest turn between the two shapes, 0–180°. */
  angle: number;
  rtMs: number;
}

export interface RotationState {
  trials: Trial[];
  answers: Answer[];
}

export type AnswerOutcome = 'correct' | 'wrong' | 'done' | 'ignored';

const key = (cells: readonly Cell[]) =>
  cells
    .map(([x, y]) => `${x},${y}`)
    .sort()
    .join(' ');

/** Moves a shape so its smallest x and y are 0, so equal shapes get equal keys. */
export function normalize(cells: readonly Cell[]): Cell[] {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - minX, y - minY] as const);
}

const turn90 = (cells: readonly Cell[]) => cells.map(([x, y]) => [-y, x] as const);
export const mirror = (cells: readonly Cell[]) => cells.map(([x, y]) => [-x, y] as const);

/** The shape in its four grid rotations, each normalized. */
function rotations(cells: readonly Cell[]): Cell[][] {
  const out: Cell[][] = [];
  let c: readonly Cell[] = cells;
  for (let i = 0; i < 4; i++) {
    out.push(normalize(c));
    c = turn90(c);
  }
  return out;
}

/**
 * True when no rotation turns the shape into its mirror image. Only such shapes are used:
 * with a symmetric shape, "rotated" and "mirrored" would look the same and both answers would be right.
 * (A grid shape can only be symmetric about a 0°, 45°, 90° or 135° axis, which these checks cover.)
 */
export function isChiral(cells: readonly Cell[]): boolean {
  const m = key(normalize(mirror(cells)));
  return rotations(cells).every((r) => key(r) !== m);
}

/** True when two shapes are the same up to rotation (not mirroring). */
export function sameUpToRotation(a: readonly Cell[], b: readonly Cell[]): boolean {
  const kb = key(normalize(b));
  return rotations(a).some((r) => key(r) === kb);
}

/** A random connected shape of `size` squares, grown one neighbor at a time. */
export function growShape(size: number, rng: Rng = Math.random): Cell[] {
  const cells: Cell[] = [[0, 0]];
  const taken = new Set(['0,0']);
  while (cells.length < size) {
    const [x, y] = cells[randomInt(cells.length, rng)];
    const dirs: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const [dx, dy] = dirs[randomInt(4, rng)];
    const k = `${x + dx},${y + dy}`;
    if (taken.has(k)) continue;
    taken.add(k);
    cells.push([x + dx, y + dy]);
  }
  return normalize(cells);
}

/** A random shape that is chiral and differs from `avoid` (the previous one). */
export function makeShape(size: number, avoid?: readonly Cell[], rng: Rng = Math.random): Cell[] {
  for (let tries = 0; ; tries++) {
    const s = growShape(size, rng);
    if (!isChiral(s)) continue;
    if (avoid && tries < 50 && (sameUpToRotation(s, avoid) || sameUpToRotation(s, mirror(avoid)))) continue;
    return s;
  }
}

/** Shortest turn between two orientations, 0–180°. */
export function shortestAngle(deg: number): number {
  const a = ((deg % 360) + 360) % 360;
  return a > 180 ? 360 - a : a;
}

/** Builds the trial list: exactly half the trials (rounded down) show a mirror image, in random order. */
export function buildTrials(settings: RotationSettings, rng: Rng = Math.random): Trial[] {
  const steps = ANGLE_STEPS[settings.angles];
  const flags = shuffle(
    Array.from({ length: settings.trials }, (_, i) => i < Math.floor(settings.trials / 2)),
    rng,
  );
  const trials: Trial[] = [];
  for (const mirrored of flags) {
    const cells = makeShape(settings.cells, trials.at(-1)?.cells, rng);
    trials.push({
      cells,
      baseAngle: [0, ...steps][randomInt(steps.length + 1, rng)],
      angle: steps[randomInt(steps.length, rng)],
      mirrored,
    });
  }
  return trials;
}

export function createGame(settings: RotationSettings, rng: Rng = Math.random): RotationState {
  return { trials: buildTrials(settings, rng), answers: [] };
}

export function currentTrial(state: RotationState): Trial | undefined {
  return state.trials[state.answers.length];
}

export function isDone(state: RotationState): boolean {
  return state.answers.length >= state.trials.length;
}

/** Records an answer for the current trial and moves on; right or wrong, every trial is answered once. */
export function answer(
  state: RotationState,
  choice: Choice,
  rtMs: number,
): { state: RotationState; outcome: AnswerOutcome; trial?: Trial; answer?: Answer } {
  const trial = currentTrial(state);
  if (!trial || (choice !== 'same' && choice !== 'mirror')) return { state, outcome: 'ignored' };
  const a: Answer = {
    choice,
    correct: (choice === 'mirror') === trial.mirrored,
    mirrored: trial.mirrored,
    angle: shortestAngle(trial.angle),
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  const next = { ...state, answers: [...state.answers, a] };
  const outcome: AnswerOutcome = isDone(next) ? 'done' : a.correct ? 'correct' : 'wrong';
  return { state: next, outcome, trial, answer: a };
}

export interface RotationSummary {
  answered: number;
  correct: number;
  errors: number;
  /** Percent of answered trials that were right. */
  accuracy: number;
  /** Mean reaction time of correct answers, ms. */
  meanRtMs: number;
  /**
   * Extra time per 90° of turn, from a least-squares line through the correct answers' times
   * against their angles. Typically positive: bigger turns take longer. null when the angles do not vary.
   */
  msPer90: number | null;
}

/** Slope of the least-squares line y = a + b·x, or null when x does not vary. */
function slope(xs: readonly number[], ys: readonly number[]): number | null {
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? null : num / den;
}

export function summarize(answers: readonly Answer[]): RotationSummary {
  const correct = answers.filter((a) => a.correct);
  const b = slope(
    correct.map((a) => a.angle),
    correct.map((a) => a.rtMs),
  );
  return {
    answered: answers.length,
    correct: correct.length,
    errors: answers.length - correct.length,
    accuracy: answers.length ? round((correct.length / answers.length) * 100) : 0,
    meanRtMs: correct.length ? Math.round(mean(correct.map((a) => a.rtMs))) : 0,
    msPer90: b == null ? null : Math.round(b * 90),
  };
}
