import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { CUSTOM, showMsOf, type FlashGridSettings } from './settings';

/** Each right tile is worth this × the number of lit tiles on its board, so bigger patterns pay more per tile. */
export const POINTS_PER_TILE_PER_SIZE = 5;
export const WRONG_PENALTY = 20;

/** Multiplier at these show times (ms); times in between are interpolated. Holds the standard 1.8 / 1.2 / 0.8 s. */
const SHOW_POINTS: readonly (readonly [ms: number, mult: number])[] = [
  [300, 1.5],
  [800, 1.2],
  [1200, 1],
  [1800, 0.85],
  [5000, 0.6],
  [10_000, 0.5],
];
export const UNLIMITED_MULTIPLIER = 0.5;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The less time to look, the higher. `null` = unlimited. */
export function showMultiplier(ms: number | null): number {
  if (ms == null) return UNLIMITED_MULTIPLIER;
  const i = SHOW_POINTS.findIndex(([t]) => ms <= t);
  if (i === 0) return SHOW_POINTS[0][1];
  if (i < 0) return SHOW_POINTS[SHOW_POINTS.length - 1][1];
  const [t0, m0] = SHOW_POINTS[i - 1];
  const [t1, m1] = SHOW_POINTS[i];
  return round2(m0 + ((m1 - m0) * (ms - t0)) / (t1 - t0));
}

/** A bigger starting grid spreads the pattern over more tiles: ×1 at 4×4, 0.1 more per step. */
export function gridMultiplier(grid: number): number {
  return round2(1 + (grid - 4) * 0.1);
}

export interface FlashGridScoreInput {
  correctTiles: number;
  /** Σ found × pattern size over boards. */
  weightedTiles: number;
  wrongTaps: number;
}

export function difficultyMultiplier(s: FlashGridSettings): number {
  return round2(showMultiplier(showMsOf(s)) * gridMultiplier(s.grid));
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
    `Difficulty multiplier: show time 0.8 s ×${showMultiplier(800)}, 1.2 s ×1, 1.8 s ×${showMultiplier(1800)}, unlimited ×${UNLIMITED_MULTIPLIER} (custom times fall in between, up to ×${showMultiplier(CUSTOM.minShowMs)}); starting grid ×1 at 4×4, +0.1 per size up (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
