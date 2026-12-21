import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { DirectionsSettings } from './settings';

/** Points per direction on a route ended at the right crossing. */
export const POINTS_PER_STEP = 20;

export const GRID_MULTIPLIER: Record<number, number> = { 5: 1, 6: 1.1, 7: 1.2 };
export const HIDDEN_MAP_MULTIPLIER = 1.3;
export const SPOKEN_MULTIPLIER = 1.1;

export interface DirectionsScoreInput {
  correct: number;
  /** False when spoken directions were picked but the browser could not speak, so they were written. */
  spoken: boolean;
}

/** Score = right routes × steps × 20, × map size, hidden map and spoken multipliers. */
export function computeScore(settings: DirectionsSettings, input: DirectionsScoreInput): ScoreBreakdown {
  const per = settings.steps * POINTS_PER_STEP;
  const parts: ScorePart[] = [{ label: 'Right crossings', detail: `${input.correct} × ${settings.steps} steps × ${POINTS_PER_STEP}`, points: input.correct * per }];
  const mult = difficultyMultiplier(settings, input.spoken);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function difficultyMultiplier(s: DirectionsSettings, spoken = s.voice === 'spoken'): number {
  const m = (GRID_MULTIPLIER[s.grid] ?? 1) * (s.showMap ? 1 : HIDDEN_MAP_MULTIPLIER) * (s.voice === 'spoken' && spoken ? SPOKEN_MULTIPLIER : 1);
  return Math.round(m * 1000) / 1000;
}

export function score(settings: DirectionsSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    correct: Number(outcome.stats.correct ?? 0),
    spoken: outcome.stats.spoken !== 'no',
  });
}

export function scoringRules(s: DirectionsSettings): string[] {
  const per = s.steps * POINTS_PER_STEP;
  return [
    `${POINTS_PER_STEP} points per direction for each route you end at the right crossing: ${per} per route at ${s.steps} steps (up to ${s.routes * per} for this round).`,
    'A wrong crossing earns nothing, however close it is.',
    `Difficulty multiplier: 6×6 streets ×${GRID_MULTIPLIER[6]}, 7×7 ×${GRID_MULTIPLIER[7]}; map hidden during the directions ×${HIDDEN_MAP_MULTIPLIER}; spoken directions ×${SPOKEN_MULTIPLIER} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
