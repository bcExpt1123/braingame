import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { MosaicFillSettings, OutlineSize, Turning } from './settings';

export const PUZZLE_BASE = 50;
export const PER_PIECE = 15;
/** Par time per puzzle: a base plus some per piece; every second under par earns SPEED_POINTS. */
export const PAR_BASE_SEC = 20;
export const PAR_PER_PIECE_SEC = 10;
export const SPEED_POINTS = 2;
export const SIZE_MULTIPLIER: Record<OutlineSize, number> = { small: 0.9, medium: 1, large: 1.2 };
export const TURNING_MULTIPLIER: Record<Turning, number> = { none: 0.8, rotate: 1, flip: 1.2 };

export const puzzlePoints = (pieces: number) => PUZZLE_BASE + PER_PIECE * pieces;
export const parSec = (pieces: number) => PAR_BASE_SEC + PAR_PER_PIECE_SEC * pieces;
export const speedBonus = (pieces: number, sec: number) => Math.max(0, Math.round((parSec(pieces) - sec) * SPEED_POINTS));

export function settingsMultiplier(s: MosaicFillSettings): number {
  return Math.round(SIZE_MULTIPLIER[s.size] * TURNING_MULTIPLIER[s.turning] * 100) / 100;
}

export function computeScore(s: MosaicFillSettings, input: { solved: number; speedPoints: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Puzzles solved', detail: `${input.solved} × ${puzzlePoints(s.pieces)}`, points: input.solved * puzzlePoints(s.pieces) }];
  if (input.speedPoints > 0) parts.push({ label: 'Speed bonus', detail: `${SPEED_POINTS} per second under par`, points: input.speedPoints });
  const m = settingsMultiplier(s);
  return buildScore(parts, m !== 1 ? { label: `${s.size} outline · ${s.turning === 'none' ? 'no turning' : s.turning}`, value: m } : undefined);
}

export function score(s: MosaicFillSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(s, { solved: n('solved'), speedPoints: n('speedPoints') });
}

export function scoringRules(s: MosaicFillSettings): string[] {
  return [
    `${PUZZLE_BASE} + ${PER_PIECE} per piece for each outline filled (${puzzlePoints(s.pieces)} with ${s.pieces} pieces).`,
    `Speed bonus: ${SPEED_POINTS} for every second under par, which is ${PAR_BASE_SEC} s + ${PAR_PER_PIECE_SEC} s per piece (${parSec(s.pieces)} s for you). Paused time doesn't count.`,
    `Outline: small ×0.9, large ×1.2. Turning: none ×0.8, rotate + flip ×1.2. Yours: ×${settingsMultiplier(s)}.`,
  ];
}
