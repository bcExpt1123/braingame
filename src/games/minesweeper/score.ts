import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { neighbors, type MinesweeperState } from './engine';
import type { MinesweeperSettings } from './settings';

/**
 * 3BV ("Bechtel's Board Benchmark Value"): the minimum number of left clicks needed
 * to clear the board = number of zero-openings + numbered cells not touching an opening.
 */
export function board3BV(state: MinesweeperState): number {
  const { rows, cols, cells } = state;
  const seen = new Uint8Array(cells.length);
  let bv = 0;
  // Each connected zero area (with its numbered border) counts once.
  for (let i = 0; i < cells.length; i++) {
    if (seen[i] || cells[i].mine || cells[i].adj !== 0) continue;
    bv++;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!;
      for (const n of neighbors(j, rows, cols)) {
        if (seen[n] || cells[n].mine) continue;
        seen[n] = 1;
        if (cells[n].adj === 0) stack.push(n);
      }
    }
  }
  // Every numbered cell not reached by an opening needs its own click.
  for (let i = 0; i < cells.length; i++) if (!seen[i] && !cells[i].mine) bv++;
  return bv;
}

export const POINTS_PER_CELL = 2;
export const POINTS_PER_3BV = 10;
/** Par speed in 3BV per second; beating it earns up to +100% of the solve points. */
export const PAR_3BV_PER_SEC = 1;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface MinesweeperScoreInput {
  rows: number;
  cols: number;
  mines: number;
  revealedSafe: number;
  bv: number;
  durationMs: number;
  won: boolean;
}

/**
 * Score = (cells cleared + solve points + speed bonus) × mine density multiplier.
 * - cells cleared: 2 per safe cell opened (partial credit on a loss).
 * - solve points (win only): 10 × 3BV — harder layouts are worth more.
 * - speed bonus (win only): solve points × (speed − par) / par, between −50% and +100%,
 *   where speed is 3BV per second and par is 1.0.
 * - density multiplier: 1 + 4 × mines / cells (beginner ≈ ×1.49, expert ≈ ×1.83).
 */
export function computeScore(input: MinesweeperScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Cells cleared', detail: `${input.revealedSafe} × ${POINTS_PER_CELL}`, points: input.revealedSafe * POINTS_PER_CELL },
  ];
  if (input.won) {
    const solve = input.bv * POINTS_PER_3BV;
    parts.push({ label: 'Board solved', detail: `3BV ${input.bv} × ${POINTS_PER_3BV}`, points: solve });
    const sec = Math.max(0.1, input.durationMs / 1000);
    const speed = input.bv / sec;
    const ratio = clamp((speed - PAR_3BV_PER_SEC) / PAR_3BV_PER_SEC, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `${speed.toFixed(2)} 3BV/s vs par ${PAR_3BV_PER_SEC.toFixed(2)}`,
      points: Math.round(solve * ratio),
    });
  }
  const density = input.mines / (input.rows * input.cols);
  const mult = Math.round((1 + 4 * density) * 100) / 100;
  return buildScore(parts, { label: `Mine density ${(density * 100).toFixed(1)}%`, value: mult });
}

export function score(settings: MinesweeperSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore({
    rows: settings.rows,
    cols: settings.cols,
    mines: settings.mines,
    revealedSafe: Number(outcome.stats.revealedSafe ?? 0),
    bv: Number(outcome.stats.bv ?? 0),
    durationMs: outcome.durationMs,
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: MinesweeperSettings): string[] {
  const density = s.mines / (s.rows * s.cols);
  return [
    `${POINTS_PER_CELL} points per safe cell opened, even if you hit a mine later.`,
    `Solving the board adds ${POINTS_PER_3BV} × its 3BV (the minimum number of clicks the layout needs).`,
    `Speed bonus: at ${PAR_3BV_PER_SEC} 3BV per second you get no bonus; faster gives up to +100% of the solve points, slower costs up to −50%.`,
    `Mine density multiplier for this board: ×${(1 + 4 * density).toFixed(2)}.`,
  ];
}
