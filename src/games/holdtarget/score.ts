import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { Frequency, HoldTargetSettings, Variability } from './settings';

export const POINTS_PER_HIT = 10;
/** Holding back is the point of the game, so it is worth more than a press. */
export const POINTS_PER_HOLD = 30;
/** Pressing on the target costs much more than a correct response earns. */
export const SLIP_PENALTY = 50;

export const FREQUENCY_MULTIPLIER: Record<Frequency, number> = { rare: 1.1, some: 1, often: 0.9 };
export const VARIABILITY_MULTIPLIER: Record<Variability, number> = { steady: 0.8, uneven: 1, wild: 1.2 };

export interface HoldTargetScoreInput {
  hits: number;
  held: number;
  slips: number;
}

export function difficultyMultiplier(s: HoldTargetSettings): number {
  return Math.round((FREQUENCY_MULTIPLIER[s.frequency] ?? 1) * (VARIABILITY_MULTIPLIER[s.variability] ?? 1) * 100) / 100;
}

/** Score = (10 × presses on other images + 30 × targets held back − 50 × presses on the target) × difficulty. */
export function computeScore(settings: HoldTargetSettings, input: HoldTargetScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Presses', detail: `${input.hits} × ${POINTS_PER_HIT}`, points: input.hits * POINTS_PER_HIT },
    { label: 'Held back on the target', detail: `${input.held} × ${POINTS_PER_HOLD}`, points: input.held * POINTS_PER_HOLD },
  ];
  if (input.slips > 0) parts.push({ label: 'Pressed on the target', detail: `${input.slips} × −${SLIP_PENALTY}`, points: -input.slips * SLIP_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: HoldTargetSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { hits: n('hits'), held: n('held'), slips: n('slips') });
}

export function scoringRules(s: HoldTargetSettings): string[] {
  return [
    `${POINTS_PER_HIT} points for each press on an image that is not the target. A missed press scores nothing.`,
    `${POINTS_PER_HOLD} points each time the target shows and you hold back.`,
    `−${SLIP_PENALTY} each time you press on the target.`,
    `Difficulty: rare target ×${FREQUENCY_MULTIPLIER.rare}, often ×${FREQUENCY_MULTIPLIER.often}; steady timing ×${VARIABILITY_MULTIPLIER.steady}, wild ×${VARIABILITY_MULTIPLIER.wild} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
