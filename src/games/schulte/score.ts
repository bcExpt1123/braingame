import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { SchulteSettings } from './settings';

export const POINTS_PER_CELL = 20;
/** Par time per cell, in seconds (5×5 → 30 s). */
export const PAR_SECONDS_PER_CELL = 1.2;
export const ERROR_PENALTY = 15;

export const CONTENT_MULTIPLIER = { numbers: 1, letters: 1.1, alternating: 1.5 } as const;
export const SHUFFLE_MULTIPLIER = 1.3;
export const NO_MARKS_MULTIPLIER = 1.1;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface SchulteScoreInput {
  cells: number;
  found: number;
  errors: number;
  durationMs: number;
  won: boolean;
}

/**
 * Score = (cells found × 20 + speed bonus − errors × 15) × difficulty multiplier.
 * Speed bonus (solved boards only) = base × (par − time) / par, between −50% and +100%.
 */
export function computeScore(settings: SchulteSettings, input: SchulteScoreInput): ScoreBreakdown {
  const base = input.found * POINTS_PER_CELL;
  const parts: ScorePart[] = [{ label: 'Cells found', detail: `${input.found} × ${POINTS_PER_CELL}`, points: base }];
  if (input.won) {
    const par = input.cells * PAR_SECONDS_PER_CELL;
    const sec = input.durationMs / 1000;
    const ratio = clamp((par - sec) / par, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `${sec.toFixed(1)} s vs par ${par.toFixed(0)} s`,
      points: Math.round(base * ratio),
    });
  }
  if (input.errors > 0) {
    parts.push({ label: 'Wrong taps', detail: `${input.errors} × −${ERROR_PENALTY}`, points: -input.errors * ERROR_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function difficultyMultiplier(s: SchulteSettings): number {
  let m = CONTENT_MULTIPLIER[s.content];
  if (s.shuffle) m *= SHUFFLE_MULTIPLIER;
  if (!s.markFound) m *= NO_MARKS_MULTIPLIER;
  return Math.round(m * 100) / 100;
}

export function score(settings: SchulteSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, {
    cells: settings.size * settings.size,
    found: Number(outcome.stats.found ?? 0),
    errors: Number(outcome.stats.errors ?? 0),
    durationMs: outcome.durationMs,
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: SchulteSettings): string[] {
  const cells = s.size * s.size;
  return [
    `${POINTS_PER_CELL} points per cell found (${cells * POINTS_PER_CELL} for this board).`,
    `Par time is ${PAR_SECONDS_PER_CELL} s per cell (${(cells * PAR_SECONDS_PER_CELL).toFixed(0)} s here). Beat it for up to +100%; slower costs up to −50%.`,
    `Each wrong tap costs ${ERROR_PENALTY} points.`,
    `Difficulty multiplier: letters ×${CONTENT_MULTIPLIER.letters}, alternating ×${CONTENT_MULTIPLIER.alternating}, shuffle ×${SHUFFLE_MULTIPLIER}, no marks ×${NO_MARKS_MULTIPLIER} (this board: ×${difficultyMultiplier(s)}).`,
  ];
}
