import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { GridSize, KindSetting, OddOneSettings } from './settings';

/** Points for finding the odd tile in round 1… */
export const BASE_POINTS = 30;
/** …plus this much per round after it, since the difference keeps shrinking. */
export const POINTS_PER_STEP = 10;
export const WRONG_TAP_PENALTY = 20;
/** Par median time to find the odd tile, per tile in the grid, ms (5×5 → 3 s). */
export const PAR_MS_PER_TILE = 120;

export const GRID_MULTIPLIER: Record<GridSize, number> = { 4: 0.9, 5: 1, 6: 1.15 };
export const KIND_MULTIPLIER: Record<KindSetting, number> = { color: 1, angle: 1, size: 1, mixed: 1.1 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface OddOneScoreInput {
  found: number;
  /** Σ round step (0-based) over found rounds. */
  stepSum: number;
  wrongTaps: number;
  medianRtMs: number;
  won: boolean;
}

export const parMs = (s: Pick<OddOneSettings, 'grid'>) => PAR_MS_PER_TILE * s.grid * s.grid;

export function difficultyMultiplier(s: OddOneSettings): number {
  return Math.round(GRID_MULTIPLIER[s.grid] * KIND_MULTIPLIER[s.kind] * 100) / 100;
}

/**
 * Score = (Σ (30 + 10 × round step) + speed bonus − 20 × wrong taps) × multiplier.
 * Speed bonus = found points × (par − median time) / par, between −50% and +100%, for a finished game.
 */
export function computeScore(settings: OddOneSettings, input: OddOneScoreInput): ScoreBreakdown {
  const found = input.found * BASE_POINTS + input.stepSum * POINTS_PER_STEP;
  const parts: ScorePart[] = [
    { label: 'Odd ones found', detail: `${input.found} found · ${BASE_POINTS} + ${POINTS_PER_STEP} per round after the first`, points: found },
  ];
  if (input.won && input.found > 0) {
    const par = parMs(settings);
    const ratio = clamp((par - input.medianRtMs) / par, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `median ${(input.medianRtMs / 1000).toFixed(2)} s vs par ${(par / 1000).toFixed(1)} s`,
      points: Math.round(found * ratio),
    });
  }
  if (input.wrongTaps > 0) {
    parts.push({ label: 'Wrong taps', detail: `${input.wrongTaps} × −${WRONG_TAP_PENALTY}`, points: -input.wrongTaps * WRONG_TAP_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: OddOneSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    found: n('found'),
    stepSum: n('stepSum'),
    wrongTaps: n('wrongTaps'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: OddOneSettings): string[] {
  const last = BASE_POINTS + POINTS_PER_STEP * (s.rounds - 1);
  return [
    `Finding the odd tile earns ${BASE_POINTS} points in round 1, and ${POINTS_PER_STEP} more each round after (${last} in round ${s.rounds}), because the difference keeps getting smaller.`,
    `Speed: par is a median of ${(parMs(s) / 1000).toFixed(1)} s per round on ${s.grid}×${s.grid}. Faster earns up to +100% of those points; slower costs up to −50%.`,
    `Each wrong tap costs ${WRONG_TAP_PENALTY} points. The round goes on until you find the odd tile.`,
    `Difficulty multiplier: 4×4 ×${GRID_MULTIPLIER[4]}, 6×6 ×${GRID_MULTIPLIER[6]}; mixed ×${KIND_MULTIPLIER.mixed} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
