import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { dotRange, type Closeness, type FairSplitSettings } from './settings';

/*
 * A round board with a straight line through it and dots scattered on both sides. Say which side
 * has more dots, or that they are even. The line is tilted and moved off center, so the bigger half
 * of the board often holds fewer dots: counting area does not work.
 */

export type Side = 'left' | 'right';
export type Choice = Side | 'even';

/** Board: a circle of this radius around (50, 50) in a 100 × 100 view box. */
export const BOARD_R = 46;
export const DOT_R = 1.7;
/** Least distance between dot centers, and from a dot center to the line. */
export const MIN_SPACING = 4.6;
export const LINE_CLEARANCE = 3;
/** The line tilts up to this many degrees from upright and sits up to this far off center. */
export const MAX_TILT_DEG = 35;
export const MAX_OFFSET = 12;
/** Share of boards that are an even split. */
export const EVEN_SHARE = 0.2;

/** Share of the dots on the bigger side, by closeness. */
export const SHARE: Record<Closeness, [number, number]> = { easy: [0.62, 0.72], normal: [0.56, 0.62], hard: [0.52, 0.56] };

/** Points for a right answer, and the most a quick answer adds (falling evenly to 0 at the time limit). */
export const POINTS_CORRECT = 50;
export const MAX_SPEED_BONUS = 50;

export interface Line {
  /** A point on the line. */
  cx: number;
  cy: number;
  /** Tilt from upright, degrees (positive leans the top to the right). */
  tiltDeg: number;
}

export interface Dot {
  x: number;
  y: number;
  side: Side;
}

export interface Board {
  line: Line;
  dots: Dot[];
  left: number;
  right: number;
  answer: Choice;
}

export interface BoardRecord {
  left: number;
  right: number;
  answer: Choice;
  /** null: time ran out. */
  given: Choice | null;
  correct: boolean;
  rtMs: number;
  speedBonus: number;
}

export interface FairSplitState {
  itemMs: number;
  boards: Board[];
  records: BoardRecord[];
}

/** Which side of the line a point is on. */
export function sideOf(line: Line, x: number, y: number): Side {
  const t = (line.tiltDeg * Math.PI) / 180;
  // The line runs along (sin t, −cos t) going up; its right-hand normal is (cos t, sin t).
  return (x - line.cx) * Math.cos(t) + (y - line.cy) * Math.sin(t) > 0 ? 'right' : 'left';
}

export function distanceToLine(line: Line, x: number, y: number): number {
  const t = (line.tiltDeg * Math.PI) / 180;
  return Math.abs((x - line.cx) * Math.cos(t) + (y - line.cy) * Math.sin(t));
}

/** The two ends of the line where it meets the board's rim. */
export function lineEnds(line: Line): [number, number, number, number] {
  const t = (line.tiltDeg * Math.PI) / 180;
  const dx = Math.sin(t);
  const dy = -Math.cos(t);
  // Solve |c + s·d − (50, 50)| = R for s.
  const ox = line.cx - 50;
  const oy = line.cy - 50;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - BOARD_R * BOARD_R;
  const root = Math.sqrt(Math.max(0, b * b - c));
  const s1 = -b - root;
  const s2 = -b + root;
  return [line.cx + s1 * dx, line.cy + s1 * dy, line.cx + s2 * dx, line.cy + s2 * dy];
}

/** Dot counts for one board: [left, right]. */
export function splitCounts(total: number, closeness: Closeness, even: boolean, rng: Rng = Math.random): [number, number] {
  if (even) {
    const half = Math.round(total / 2);
    return [half, half];
  }
  const [lo, hi] = SHARE[closeness];
  const share = lo + rng() * (hi - lo);
  let big = Math.round(total * share);
  if (big * 2 <= total) big = Math.floor(total / 2) + 1;
  const small = total - big;
  return rng() < 0.5 ? [big, small] : [small, big];
}

/** Scatters `count` dots on one side of the line, apart from each other; null if they don't fit. */
function scatter(line: Line, side: Side, count: number, placed: Dot[], rng: Rng): Dot[] | null {
  const out: Dot[] = [];
  const all = placed.slice();
  const rim = BOARD_R - DOT_R - 0.8;
  for (let tries = 0; out.length < count && tries < count * 400; tries++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * rim;
    const x = 50 + r * Math.cos(a);
    const y = 50 + r * Math.sin(a);
    if (sideOf(line, x, y) !== side || distanceToLine(line, x, y) < LINE_CLEARANCE) continue;
    if (all.some((d) => (d.x - x) ** 2 + (d.y - y) ** 2 < MIN_SPACING * MIN_SPACING)) continue;
    const dot = { x: round(x, 2), y: round(y, 2), side };
    out.push(dot);
    all.push(dot);
  }
  return out.length === count ? out : null;
}

export function makeBoard(total: number, closeness: Closeness, even: boolean, rng: Rng = Math.random): Board {
  const [left, right] = splitCounts(total, closeness, even, rng);
  for (let attempt = 0; ; attempt++) {
    // Fall back to a centered, upright line if a tilted one keeps leaving too little room.
    const wild = attempt < 30;
    const line: Line = {
      cx: round(50 + (wild ? (rng() * 2 - 1) * MAX_OFFSET : 0), 2),
      cy: 50,
      tiltDeg: round(wild ? (rng() * 2 - 1) * MAX_TILT_DEG : 0, 1),
    };
    const l = scatter(line, 'left', left, [], rng);
    const r = l && scatter(line, 'right', right, l, rng);
    if (l && r) return { line, dots: shuffle([...l, ...r], rng), left, right, answer: left > right ? 'left' : left < right ? 'right' : 'even' };
    if (attempt > 60) throw new Error(`Cannot fit ${left} + ${right} dots`);
  }
}

export function createGame(settings: FairSplitSettings, rng: Rng = Math.random): FairSplitState {
  const range = dotRange(settings.dots);
  const evens = Math.round(settings.rounds * EVEN_SHARE);
  const kinds = shuffle(
    Array.from({ length: settings.rounds }, (_, i) => i < evens),
    rng,
  );
  const boards = kinds.map((even) => makeBoard(range.min + randomInt(range.max - range.min + 1, rng), settings.closeness, even, rng));
  return { itemMs: settings.itemSec * 1000, boards, records: [] };
}

export const currentBoard = (s: FairSplitState): Board | undefined => s.boards[s.records.length];
export const isDone = (s: FairSplitState) => s.records.length >= s.boards.length;

export function speedBonus(rtMs: number, limitMs: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / limitMs)));
}

/** Answers the board on screen (`given` null when time ran out). */
export function answer(state: FairSplitState, given: Choice | null, rtMs: number): { state: FairSplitState; record: BoardRecord } | null {
  const b = currentBoard(state);
  if (!b) return null;
  const rt = Math.max(0, Math.round(rtMs));
  const correct = given === b.answer;
  const record: BoardRecord = { left: b.left, right: b.right, answer: b.answer, given, correct, rtMs: rt, speedBonus: correct ? speedBonus(rt, state.itemMs) : 0 };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface FairSplitSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
  /** Right answers on even boards, out of how many. */
  evenRight: number;
  evenTotal: number;
}

export function summarize(state: FairSplitState): FairSplitSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  const evens = r.filter((x) => x.answer === 'even');
  return {
    answered: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    speedBonus: right.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
    evenRight: evens.filter((x) => x.correct).length,
    evenTotal: evens.length,
  };
}

export const CHOICE_LABEL: Record<Choice, string> = { left: 'left', right: 'right', even: 'even' };
