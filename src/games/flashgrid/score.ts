import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { FlashGridSettings, GridSize, ShowTimeId } from './settings';

/** Each right tile is worth this × the number of lit tiles on its board, so bigger patterns pay more per tile. */
export const POINTS_PER_TILE_PER_SIZE = 5;
export const WRONG_PENALTY = 20;

export const SHOW_MULTIPLIER: Record<ShowTimeId, number> = { long: 0.85, normal: 1, short: 1.2 };
/** A bigger starting grid spreads the pattern over more tiles. */
export const GRID_MULTIPLIER: Record<GridSize, number> = { 4: 1, 5: 1.1, 6: 1.2, 7: 1.3 };

export interface FlashGridScoreInput {
  correctTiles: number;
  /** Σ found × pattern size over boards. */
  weightedTiles: number;
  wrongTaps: number;
}

export function difficultyMultiplier(s: FlashGridSettings): number {
  return Math.round((SHOW_MULTIPLIER[s.show] ?? 1) * (GRID_MULTIPLIER[s.grid] ?? 1) * 100) / 100;
}

/** Score = (5 × Σ right tiles × their board's pattern size − 20 × wrong taps) × difficulty. */
export function computeScore(settings: FlashGridSettings, input: FlashGridScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    {
      label: 'Tiles remembered',
      detail: `${input.correctTiles} ${input.correctTiles === 1 ? 'tile' : 'tiles'}, ${POINTS_PER_TILE_PER_SIZE} × pattern size each`,
      points: input.weightedTiles * POINTS_PER_TILE_PER_SIZE,
    },
  ];
  if (input.wrongTaps > 0) {
    parts.push({ label: 'Wrong tiles', detail: `${input.wrongTaps} × −${WRONG_PENALTY}`, points: -input.wrongTaps * WRONG_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: FlashGridSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correctTiles: n('correctTiles'), weightedTiles: n('weightedTiles'), wrongTaps: n('wrongTaps') });
}

export function scoringRules(s: FlashGridSettings): string[] {
  return [
    `Each right tile earns ${POINTS_PER_TILE_PER_SIZE} × the number of lit tiles on that board: ${POINTS_PER_TILE_PER_SIZE * 4} per tile on a 4-tile pattern, ${POINTS_PER_TILE_PER_SIZE * 8} on an 8-tile one.`,
    `Each board gives you one tap per lit tile. A perfect board adds a tile to the next pattern (the grid grows to fit); any wrong tile takes one away.`,
    `−${WRONG_PENALTY} for each wrong tile.`,
    `Difficulty multiplier: short show ×${SHOW_MULTIPLIER.short}, long show ×${SHOW_MULTIPLIER.long}; starting grid 5×5 ×${GRID_MULTIPLIER[5]}, 6×6 ×${GRID_MULTIPLIER[6]}, 7×7 ×${GRID_MULTIPLIER[7]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
