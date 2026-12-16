import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BASE_POINTS, MAX_DELTA, POINTS_PER_HALVING, WRONG_PENALTY_MS } from './engine';
import { effectiveType, type ShadeSpotSettings } from './settings';

/** Mixed keeps you switching between kinds of difference. */
export const MIXED_MULTIPLIER = 1.1;

export function difficultyMultiplier(s: ShadeSpotSettings): number {
  return effectiveType(s) === 'mixed' ? MIXED_MULTIPLIER : 1;
}

export interface ShadeSpotScoreInput {
  found: number;
  /** Sum of points for the tiles found (more for smaller differences). */
  points: number;
  wrongTaps: number;
}

/** Score = Σ (10 + 20 × log2(16 ÷ Δ)) over tiles found, × 1.1 for mixed. Wrong taps cost time, not points. */
export function computeScore(settings: ShadeSpotSettings, input: ShadeSpotScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Tiles found', detail: `${input.found}, scored by difference`, points: input.points }];
  if (input.wrongTaps > 0) parts.push({ label: 'Wrong taps', detail: `${input.wrongTaps} × −${WRONG_PENALTY_MS / 1000} s on the clock`, points: 0 });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Mixed', value: mult } : undefined);
}

export function score(settings: ShadeSpotSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { found: n('found'), points: n('points'), wrongTaps: n('wrongTaps') });
}

export function scoringRules(s: ShadeSpotSettings): string[] {
  return [
    `Each tile found scores ${BASE_POINTS} + ${POINTS_PER_HALVING} for every halving of the difference below Δ${MAX_DELTA}: 18 at Δ12, 50 at Δ4, 70 at Δ2, 90 at Δ1.`,
    'Δ is the color difference in OKLab (ΔE × 100), the same scale for hue, lightness and saturation; about 2 is the smallest most people see side by side.',
    'Each kind of difference keeps its own Δ: ×0.8 after a tile found on the first tap, ×1.25 after one that took wrong taps. The grid grows from 3×3 to 8×8, one size every 4 tiles found.',
    `A wrong tap takes ${WRONG_PENALTY_MS / 1000} s off the clock.`,
    `Mixed ×${MIXED_MULTIPLIER} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
