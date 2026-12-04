import { pickUnique, randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { ShapeSeqSettings } from './settings';

export const SHAPES = ['circle', 'square', 'hexagon', 'star', 'triangle', 'arrow', 'ell'] as const;
export type ShapeId = (typeof SHAPES)[number];
/** Shapes with no turn symmetry, so every 45° step of a rotation rule is plain to see. */
export const TURNABLE: readonly ShapeId[] = ['arrow', 'ell'];
export const SHAPE_NAME: Record<ShapeId, string> = { circle: 'circle', square: 'square', hexagon: 'hexagon', star: 'star', triangle: 'triangle', arrow: 'arrow', ell: 'L shape' };
/** Turning by this many degrees gives the same picture (0: any turn, as for a circle). */
export const SYMMETRY: Record<ShapeId, number> = { circle: 0, square: 90, hexagon: 60, star: 72, triangle: 120, arrow: 360, ell: 360 };

export const COLORS = [
  { id: 'red', hex: '#e5484d' },
  { id: 'orange', hex: '#f08a24' },
  { id: 'yellow', hex: '#d9a900' },
  { id: 'green', hex: '#2fa36b' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'purple', hex: '#8b5cf6' },
] as const;
export const SIZE_LEVELS = 5;
export const MAX_COUNT = 5;

export const DIMENSIONS = ['size', 'color', 'rotation', 'count'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export interface Tile {
  shape: ShapeId;
  /** 0 (smallest) … SIZE_LEVELS − 1. */
  size: number;
  /** Index into COLORS. */
  color: number;
  /** Degrees, a multiple of 45 in [0, 360). */
  rotation: number;
  /** Copies of the shape in the tile, 1 … MAX_COUNT. */
  count: number;
}

/** Shown tiles; the answer is the next one. */
export const TERMS = 4;

/** Rotation folded by the shape's symmetry, so two tiles that look the same get the same key. */
export function visualRotation(shape: ShapeId, rotation: number): number {
  const period = SYMMETRY[shape];
  if (period === 0) return 0;
  return ((rotation % period) + period) % period;
}

/** Same key ⇔ the tiles look the same. */
export function tileKey(t: Tile): string {
  return `${t.shape}|${t.size}|${t.color}|${visualRotation(t.shape, t.rotation)}|${t.count}`;
}

export interface Rule {
  dim: Dimension;
  /** Value of the tile at position i (0 … TERMS). */
  at: (i: number) => number;
  /** Plain words for after the answer, read after the feature's name, e.g. "turns 90° clockwise each step". */
  text: string;
}

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** Builds a rule for one feature. All values stay in range for positions 0 … TERMS. */
export function makeRule(dim: Dimension, rng: Rng = Math.random): Rule {
  switch (dim) {
    case 'size': {
      const kind = randomInt(3, rng);
      if (kind === 0) return { dim, at: (i) => i, text: 'grows each step' };
      if (kind === 1) return { dim, at: (i) => SIZE_LEVELS - 1 - i, text: 'shrinks each step' };
      const [a, b] = pickUnique([0, 1, 2, 3, 4], 2, rng).sort((x, y) => x - y);
      return rng() < 0.5 ? { dim, at: (i) => (i % 2 ? b : a), text: 'small, big, small, big…' } : { dim, at: (i) => (i % 2 ? a : b), text: 'big, small, big, small…' };
    }
    case 'color': {
      const period = rng() < 0.5 ? 2 : 3;
      const cycle = pickUnique(COLORS.map((_, i) => i), period, rng);
      return { dim, at: (i) => cycle[i % period], text: `repeats ${cycle.map((c) => COLORS[c].id).join(', ')}` };
    }
    case 'rotation': {
      const step = (rng() < 0.5 ? 45 : 90) * (rng() < 0.5 ? 1 : -1);
      const start = randomInt(8, rng) * 45;
      return { dim, at: (i) => norm360(start + i * step), text: `turns ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'counterclockwise'} each step` };
    }
    case 'count': {
      const kind = randomInt(3, rng);
      if (kind === 0) return { dim, at: (i) => i + 1, text: 'one more each step' };
      if (kind === 1) return { dim, at: (i) => MAX_COUNT - i, text: 'one fewer each step' };
      const [a, b] = pickUnique([1, 2, 3, 4], 2, rng);
      return { dim, at: (i) => (i % 2 ? b : a), text: `${a}, ${b}, ${a}, ${b}…` };
    }
  }
}

export interface Puzzle {
  rules: Rule[];
  /** TERMS tiles shown in a row. */
  terms: Tile[];
  answer: Tile;
  /** Four choices, the answer among them; all look different. */
  options: Tile[];
  answerIndex: number;
}

/** Wrong values for one feature of the answer: what a slip or a half-seen rule would give. */
function wrongValues(dim: Dimension, answer: Tile, rule: Rule | undefined, rng: Rng): number[] {
  const v = answer[dim];
  const out: number[] = [];
  if (rule) {
    out.push(rule.at(TERMS - 1), rule.at(TERMS - 2)); // stopped a step early, or two steps back
    if (dim === 'rotation') out.push(norm360(v + 2 * (rule.at(1) - rule.at(0))), norm360(v + 180));
  }
  switch (dim) {
    case 'size':
      out.push(v + 1, v - 1, v + 2, v - 2);
      return out.filter((x) => x >= 0 && x < SIZE_LEVELS);
    case 'count':
      out.push(v + 1, v - 1, v + 2);
      return out.filter((x) => x >= 1 && x <= MAX_COUNT);
    case 'color':
      out.push(...shuffle(COLORS.map((_, i) => i), rng));
      return out;
    case 'rotation':
      out.push(norm360(v + 90), norm360(v - 90), norm360(v + 45));
      return out;
  }
}

/**
 * A puzzle where `ruleCount` features change by a rule and the others stay the same. The three wrong choices each
 * get one feature wrong (preferring the features that change), so every choice is a near miss.
 */
export function makePuzzle(ruleCount: number, rng: Rng = Math.random): Puzzle {
  const dims = pickUnique(DIMENSIONS, Math.max(1, Math.min(DIMENSIONS.length, ruleCount)), rng);
  const rules = dims.map((d) => makeRule(d, rng));
  const turning = dims.includes('rotation');
  const shape = turning ? TURNABLE[randomInt(TURNABLE.length, rng)] : SHAPES[randomInt(SHAPES.length, rng)];
  // Fixed features: a mid size, one color, upright (or a random turn for a shape that shows it), one shape.
  const fixed: Tile = {
    shape,
    size: 2 + randomInt(2, rng),
    color: randomInt(COLORS.length, rng),
    rotation: SYMMETRY[shape] === 360 ? randomInt(4, rng) * 90 : 0,
    count: 1 + randomInt(2, rng),
  };
  const tileAt = (i: number): Tile => {
    const t = { ...fixed };
    for (const r of rules) t[r.dim] = r.at(i);
    return t;
  };
  const terms = Array.from({ length: TERMS }, (_, i) => tileAt(i));
  const answer = tileAt(TERMS);

  const seen = new Set([tileKey(answer)]);
  const wrong: Tile[] = [];
  const tryAdd = (t: Tile) => {
    const k = tileKey(t);
    if (wrong.length < 3 && !seen.has(k)) {
      seen.add(k);
      wrong.push(t);
    }
  };
  // Round-robin over the changing features first, then the fixed ones.
  const order: Dimension[] = [...shuffle(dims, rng), ...shuffle(DIMENSIONS.filter((d) => !dims.includes(d)), rng)];
  const pools = order.map((d) => ({ d, vals: wrongValues(d, answer, rules.find((r) => r.dim === d), rng) }));
  for (let round = 0; wrong.length < 3 && round < 12; round++) {
    for (const { d, vals } of pools) if (vals[round] !== undefined) tryAdd({ ...answer, [d]: vals[round] });
  }
  // Last resort (never needed in practice): a different shape.
  for (const s of SHAPES) tryAdd({ ...answer, shape: s });

  const options = shuffle([answer, ...wrong], rng);
  return { rules, terms, answer, options, answerIndex: options.findIndex((o) => tileKey(o) === tileKey(answer)) };
}

const DIM_NAME: Record<Dimension, string> = { size: 'Size', color: 'Color', rotation: 'Rotation', count: 'Count' };
/** "Size: grows each step · Color: repeats red, blue". */
export const ruleText = (p: Pick<Puzzle, 'rules'>) => p.rules.map((r) => `${DIM_NAME[r.dim]}: ${r.text}`).join(' · ');

export interface Answer {
  /** Option picked, or null when time ran out. */
  choice: number | null;
  correct: boolean;
  rtMs: number;
}

export interface ShapeSeqState {
  ruleCount: number;
  puzzles: Puzzle[];
  answers: Answer[];
}

export function createGame(settings: ShapeSeqSettings, rng: Rng = Math.random): ShapeSeqState {
  return { ruleCount: settings.rules, puzzles: Array.from({ length: settings.puzzles }, () => makePuzzle(settings.rules, rng)), answers: [] };
}

export const currentPuzzle = (s: ShapeSeqState): Puzzle | undefined => s.puzzles[s.answers.length];
export const isDone = (s: ShapeSeqState) => s.answers.length >= s.puzzles.length;

/** Answers the current puzzle with option `choice`, or null for a timeout. */
export function answer(
  state: ShapeSeqState,
  choice: number | null,
  rtMs: number,
): { state: ShapeSeqState; outcome: 'next' | 'done' | 'ignored'; puzzle?: Puzzle; answer?: Answer } {
  const p = currentPuzzle(state);
  if (!p || (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= p.options.length))) return { state, outcome: 'ignored' };
  const a: Answer = { choice, correct: choice === p.answerIndex, rtMs: Math.max(0, Math.round(rtMs)) };
  const next = { ...state, answers: [...state.answers, a] };
  return { state: next, outcome: isDone(next) ? 'done' : 'next', puzzle: p, answer: a };
}

export interface ShapeSeqSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  /** Right-answer times, ms. */
  correctRts: number[];
}

export function summarize(s: ShapeSeqState): ShapeSeqSummary {
  const ok = s.answers.filter((a) => a.correct);
  return {
    answered: s.answers.length,
    correct: ok.length,
    wrong: s.answers.filter((a) => !a.correct && a.choice !== null).length,
    timeouts: s.answers.filter((a) => a.choice === null).length,
    correctRts: ok.map((a) => a.rtMs),
  };
}

/** Readable tile for logs and screen readers, e.g. "2 large red arrows turned 90°". */
export function tileText(t: Tile): string {
  const size = ['tiny', 'small', 'medium', 'large', 'huge'][t.size];
  const turn = visualRotation(t.shape, t.rotation);
  return `${t.count} ${size} ${COLORS[t.color].id} ${SHAPE_NAME[t.shape]}${t.count > 1 ? 's' : ''}${turn ? ` turned ${turn}°` : ''}`;
}
