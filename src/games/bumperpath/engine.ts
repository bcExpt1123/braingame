import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';

/** A diagonal bumper: "/" runs from bottom left to top right, "\" from top left to bottom right. */
export type Bumper = '/' | '\\';
export type Side = 'top' | 'right' | 'bottom' | 'left';

/** A gate on the edge of the board: the side, and the row or column along it (0-based). */
export interface Port {
  side: Side;
  index: number;
}

export interface Board {
  size: number;
  /** Row-major, null for an empty cell. */
  cells: (Bumper | null)[];
}

export interface Cell {
  r: number;
  c: number;
}

export interface Trace {
  /** Cells the ball passes through, in order. */
  cells: Cell[];
  /** Cells where it bounced. */
  bounces: Cell[];
  exit: Port;
}

export const portKey = (p: Port) => `${p.side}${p.index}`;
export const samePort = (a: Port, b: Port) => a.side === b.side && a.index === b.index;

/** Every gate around a board, clockwise from the top left. */
export function allPorts(size: number): Port[] {
  const out: Port[] = [];
  for (const side of ['top', 'right', 'bottom', 'left'] as const) for (let i = 0; i < size; i++) out.push({ side, index: i });
  return out;
}

/** The cell just outside a gate, and the direction a ball launched from it moves in. */
function launch(size: number, p: Port): { r: number; c: number; dr: number; dc: number } {
  switch (p.side) {
    case 'top':
      return { r: -1, c: p.index, dr: 1, dc: 0 };
    case 'bottom':
      return { r: size, c: p.index, dr: -1, dc: 0 };
    case 'left':
      return { r: p.index, c: -1, dr: 0, dc: 1 };
    case 'right':
      return { r: p.index, c: size, dr: 0, dc: -1 };
  }
}

/** New direction after a bumper. "/" turns right-moving balls up; "\" turns them down. */
export function deflect(b: Bumper, dr: number, dc: number): [number, number] {
  return b === '/' ? [-dc, -dr] : [dc, dr];
}

/**
 * Follows a ball launched from `entry` until it leaves the board. Two-sided diagonal bumpers make
 * every path reversible, so a ball from an edge always leaves again, and never by the gate it came in.
 */
export function trace(board: Board, entry: Port): Trace {
  const n = board.size;
  let { r, c, dr, dc } = launch(n, entry);
  const cells: Cell[] = [];
  const bounces: Cell[] = [];
  for (let guard = 0; guard < 4 * n * n + 4; guard++) {
    r += dr;
    c += dc;
    if (r < 0) return { cells, bounces, exit: { side: 'top', index: c } };
    if (r >= n) return { cells, bounces, exit: { side: 'bottom', index: c } };
    if (c < 0) return { cells, bounces, exit: { side: 'left', index: r } };
    if (c >= n) return { cells, bounces, exit: { side: 'right', index: r } };
    cells.push({ r, c });
    const b = board.cells[r * n + c];
    if (b) {
      bounces.push({ r, c });
      [dr, dc] = deflect(b, dr, dc);
    }
  }
  throw new Error('Ball path did not leave the board');
}

export interface Round {
  board: Board;
  entry: Port;
  trace: Trace;
}

/**
 * A board with `bumpers` bumpers and a launch gate whose path bounces at least
 * min(3, the most any gate gets) times, so the ball always meets some bumpers.
 */
export function makeRound(size: number, bumpers: number, rng: Rng = Math.random): Round {
  const count = Math.min(bumpers, size * size);
  for (let attempt = 0; ; attempt++) {
    const cells: (Bumper | null)[] = Array(size * size).fill(null);
    for (const i of shuffle(
      Array.from({ length: size * size }, (_, k) => k),
      rng,
    ).slice(0, count))
      cells[i] = rng() < 0.5 ? '/' : '\\';
    const board = { size, cells };
    const options = allPorts(size).map((entry) => ({ entry, trace: trace(board, entry) }));
    const most = Math.max(...options.map((o) => o.trace.bounces.length));
    if (most === 0 && attempt < 50) continue;
    const need = Math.max(1, Math.min(3, most));
    const good = options.filter((o) => o.trace.bounces.length >= need);
    const pick = good[randomInt(good.length, rng)];
    return { board, entry: pick.entry, trace: pick.trace };
  }
}

export interface RoundResult {
  answer: Port;
  correct: boolean;
  bounces: number;
  rtMs: number;
  points: number;
}

/** Points for a right exit: 10 + 5 per bumper on the board + 5 per bounce on the path. */
export function pointsFor(bumpers: number, bounces: number): number {
  return 10 + 5 * bumpers + 5 * bounces;
}

export function judge(round: Round, answer: Port, bumpers: number, rtMs: number): RoundResult {
  const correct = samePort(answer, round.trace.exit);
  const bounces = round.trace.bounces.length;
  return { answer, correct, bounces, rtMs: Math.max(0, Math.round(rtMs)), points: correct ? pointsFor(bumpers, bounces) : 0 };
}

export interface Summary {
  rounds: number;
  correct: number;
  accuracy: number;
  points: number;
  medianRtMs: number;
  /** Right exits out of rounds, by bounces on the path (1, 2, 3, 4+). */
  byBounces: { label: string; right: number; total: number }[];
}

export function summarize(results: readonly RoundResult[]): Summary {
  const right = results.filter((r) => r.correct);
  const groups = ['1', '2', '3', '4+'].map((label, i) => {
    const inGroup = results.filter((r) => (i === 3 ? r.bounces >= 4 : r.bounces === i + 1));
    return { label, right: inGroup.filter((r) => r.correct).length, total: inGroup.length };
  });
  return {
    rounds: results.length,
    correct: right.length,
    accuracy: results.length ? round((right.length / results.length) * 100) : 0,
    points: right.reduce((s, r) => s + r.points, 0),
    medianRtMs: Math.round(median(results.map((r) => r.rtMs))),
    byBounces: groups.filter((g) => g.total > 0),
  };
}

const SIDE_NAME: Record<Side, string> = { top: 'top', right: 'right', bottom: 'bottom', left: 'left' };
/** "top 3" (1-based) for the log. */
export const portText = (p: Port) => `${SIDE_NAME[p.side]} ${p.index + 1}`;
