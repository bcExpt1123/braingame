import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { GridSize, HarborRouteSettings, MoveSlack } from './settings';

export const PUZZLE_POINTS = 60;
export const SPARE_MOVE_POINTS = 10;
export const CAUGHT_PENALTY = 10;
export const SIZE_MULTIPLIER: Record<GridSize, number> = { small: 0.9, medium: 1, large: 1.2 };
export const PATROL_MULTIPLIER: Record<number, number> = { 1: 0.85, 2: 1, 3: 1.15, 4: 1.3 };
export const MOVES_MULTIPLIER: Record<MoveSlack, number> = { tight: 1.25, normal: 1, roomy: 0.85 };

export function settingsMultiplier(s: HarborRouteSettings): number {
  return Math.round(SIZE_MULTIPLIER[s.size] * (PATROL_MULTIPLIER[s.patrols] ?? 1) * MOVES_MULTIPLIER[s.moves] * 100) / 100;
}

export interface ScoreInput {
  solved: number;
  /** Moves left under the allowance, summed over solved harbors. */
  spareMoves: number;
  caught: number;
}

export function computeScore(s: HarborRouteSettings, input: ScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Harbors crossed', detail: `${input.solved} × ${PUZZLE_POINTS}`, points: input.solved * PUZZLE_POINTS }];
  if (input.spareMoves > 0) parts.push({ label: 'Moves to spare', detail: `${input.spareMoves} × ${SPARE_MOVE_POINTS}`, points: input.spareMoves * SPARE_MOVE_POINTS });
  if (input.caught > 0) parts.push({ label: 'Caught', detail: `${input.caught} × −${CAUGHT_PENALTY}`, points: -input.caught * CAUGHT_PENALTY });
  const m = settingsMultiplier(s);
  return buildScore(parts, m !== 1 ? { label: `${s.size} · ${s.patrols} patrol${s.patrols === 1 ? '' : 's'} · ${s.moves} moves`, value: m } : undefined);
}

export function score(s: HarborRouteSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(s, { solved: n('solved'), spareMoves: n('spareMoves'), caught: n('caught') });
}

export function scoringRules(s: HarborRouteSettings): string[] {
  return [
    `${PUZZLE_POINTS} for each harbor crossed to the dock.`,
    `${SPARE_MOVE_POINTS} for each move left unused under the allowance. The fewest possible moves (waits count) are found by a solver, so every harbor can be crossed.`,
    `−${CAUGHT_PENALTY} each time a run gets caught. Your plan is kept, so you can fix it and go again.`,
    `Harbor: small ×0.9, large ×1.2. Patrols: 1 ×0.85 … 4 ×1.3. Moves: tight ×1.25, roomy ×0.85. Yours: ×${settingsMultiplier(s)}.`,
  ];
}
