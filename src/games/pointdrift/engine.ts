import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { SWITCH_CHANCE, type PointDriftSettings } from './settings';

export type Dir = 'left' | 'right' | 'up' | 'down';
export const DIRS: readonly Dir[] = ['left', 'right', 'up', 'down'];
export const ANGLE: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };
export const VEC: Record<Dir, [number, number]> = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
/** Orange leaves: answer where they point. Green leaves: answer where they move. */
export type Task = 'point' | 'move';

/** Share of trials where the leaves point one way and move another. */
export const INCONGRUENT = 0.75;
/** Leaves in a group. */
export const LEAVES = 7;
/** Time to answer before a trial counts as missed, ms. */
export const RESPONSE_MS = 3000;

export interface Leaf {
  /** Start position, 0–1 of the field. */
  x: number;
  y: number;
}

export interface Trial {
  task: Task;
  point: Dir;
  move: Dir;
  /** The answer: `point` or `move`, by task. */
  answer: Dir;
  congruent: boolean;
  /** Did the task change from the trial before? (false for the first) */
  switched: boolean;
  leaves: Leaf[];
}

/** Leaves scattered loosely around the middle, not too close to each other. */
export function scatter(rng: Rng): Leaf[] {
  const out: Leaf[] = [];
  for (let tries = 0; out.length < LEAVES && tries < 500; tries++) {
    const p = { x: 0.2 + rng() * 0.6, y: 0.2 + rng() * 0.6 };
    if (out.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 0.13)) out.push(p);
  }
  while (out.length < LEAVES) out.push({ x: 0.2 + rng() * 0.6, y: 0.2 + rng() * 0.6 });
  return out;
}

export function makeTrial(task: Task, switched: boolean, rng: Rng = Math.random): Trial {
  const point = DIRS[randomInt(4, rng)];
  const congruent = rng() >= INCONGRUENT;
  const move = congruent ? point : DIRS.filter((d) => d !== point)[randomInt(3, rng)];
  return { task, point, move, answer: task === 'point' ? point : move, congruent, switched, leaves: scatter(rng) };
}

export function makeTrials(settings: PointDriftSettings, rng: Rng = Math.random): Trial[] {
  const p = SWITCH_CHANCE[settings.switchRate];
  const out: Trial[] = [];
  let task: Task = rng() < 0.5 ? 'point' : 'move';
  for (let i = 0; i < settings.trials; i++) {
    const sw = i > 0 && rng() < p;
    if (sw) task = task === 'point' ? 'move' : 'point';
    out.push(makeTrial(task, sw, rng));
  }
  return out;
}

/** Leaf position after `ms`, wrapping around the field so the group never leaves it. */
export function leafAt(leaf: Leaf, move: Dir, ms: number, speed: number): Leaf {
  const [vx, vy] = VEC[move];
  const d = (speed * ms) / 1000;
  const wrap = (v: number) => ((v % 1) + 1) % 1;
  return { x: wrap(leaf.x + vx * d), y: wrap(leaf.y + vy * d) };
}

export type Result = 'correct' | 'wrong' | 'miss';

export interface Answer {
  n: number;
  task: Task;
  switched: boolean;
  congruent: boolean;
  answer: Dir;
  said: Dir | null;
  result: Result;
  rtMs: number | null;
}

export function answerTrial(t: Trial, n: number, said: Dir | null, rtMs: number | null): Answer {
  const result: Result = said == null ? 'miss' : said === t.answer ? 'correct' : 'wrong';
  return { n, task: t.task, switched: t.switched, congruent: t.congruent, answer: t.answer, said, result, rtMs: rtMs == null ? null : Math.round(rtMs) };
}

export interface PointDriftSummary {
  trials: number;
  correct: number;
  wrong: number;
  missed: number;
  accuracy: number;
  medianMs: number;
  switchCostMs: number;
  /** Right answers on trials where pointing and moving disagree, %. */
  incongruentAccuracy: number;
  switchCorrect: number;
}

export function summarize(answers: readonly Answer[]): PointDriftSummary {
  const right = answers.filter((a) => a.result === 'correct');
  const rt = (xs: Answer[]) => Math.round(median(xs.map((a) => a.rtMs ?? 0)));
  const sw = right.filter((a) => a.switched);
  const rep = right.filter((a) => !a.switched && a.n > 1);
  const inc = answers.filter((a) => !a.congruent);
  return {
    trials: answers.length,
    correct: right.length,
    wrong: answers.filter((a) => a.result === 'wrong').length,
    missed: answers.filter((a) => a.result === 'miss').length,
    accuracy: answers.length ? Math.round((right.length / answers.length) * 100) : 0,
    medianMs: rt(right),
    switchCostMs: sw.length && rep.length ? rt(sw) - rt(rep) : 0,
    incongruentAccuracy: inc.length ? Math.round((inc.filter((a) => a.result === 'correct').length / inc.length) * 100) : 0,
    switchCorrect: sw.length,
  };
}
