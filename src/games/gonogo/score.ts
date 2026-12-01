import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { GoNoGoSettings, StimulusSet, WindowId } from './settings';

export const POINTS_PER_HIT = 30;
/** Holding back is the point of the game, so it is worth more than a tap. */
export const POINTS_PER_HOLD = 50;
export const FALSE_ALARM_PENALTY = 50;
/** Small, so that never tapping is not a strategy. */
export const MISS_PENALTY = 10;
/** Par median reaction time of hits, ms. */
export const PAR_RT_MS = 500;

export const GO_SHARE_MULTIPLIER: Record<number, number> = { 70: 1, 80: 1.15 };
export const SET_MULTIPLIER: Record<StimulusSet, number> = { colors: 1, shapes: 1.1 };
export const SPEED_MULTIPLIER: Record<WindowId, number> = { slow: 0.9, normal: 1, fast: 1.2 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface GoNoGoScoreInput {
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  medianRtMs: number;
  won: boolean;
}

export function difficultyMultiplier(s: GoNoGoSettings): number {
  const m = (GO_SHARE_MULTIPLIER[s.goPct] ?? 1) * (SET_MULTIPLIER[s.set] ?? 1) * (SPEED_MULTIPLIER[s.speed] ?? 1);
  return Math.round(m * 100) / 100;
}

/**
 * Score = (30 × hits + speed bonus + 50 × holds − 50 × false alarms − 10 × misses) × difficulty.
 * Speed bonus = hit points × (500 − median RT) / 500, between −50% and +100%, for a finished round.
 */
export function computeScore(settings: GoNoGoSettings, input: GoNoGoScoreInput): ScoreBreakdown {
  const hitPoints = input.hits * POINTS_PER_HIT;
  const parts: ScorePart[] = [{ label: 'Taps on target', detail: `${input.hits} × ${POINTS_PER_HIT}`, points: hitPoints }];
  if (input.won && input.hits > 0) {
    const ratio = clamp((PAR_RT_MS - input.medianRtMs) / PAR_RT_MS, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `median ${input.medianRtMs} ms vs par ${PAR_RT_MS} ms`,
      points: Math.round(hitPoints * ratio),
    });
  }
  parts.push({ label: 'Held back', detail: `${input.correctRejections} × ${POINTS_PER_HOLD}`, points: input.correctRejections * POINTS_PER_HOLD });
  if (input.falseAlarms > 0) {
    parts.push({ label: 'False alarms', detail: `${input.falseAlarms} × −${FALSE_ALARM_PENALTY}`, points: -input.falseAlarms * FALSE_ALARM_PENALTY });
  }
  if (input.misses > 0) {
    parts.push({ label: 'Missed targets', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: GoNoGoSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    hits: n('hits'),
    misses: n('misses'),
    falseAlarms: n('falseAlarms'),
    correctRejections: n('correctRejections'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: GoNoGoSettings): string[] {
  return [
    `${POINTS_PER_HIT} points for each tap on the target.`,
    `Speed: par is a median of ${PAR_RT_MS} ms per tap. Faster earns up to +100% of the tap points; slower costs up to −50%.`,
    `${POINTS_PER_HOLD} points each time you hold back on something that is not the target, and −${FALSE_ALARM_PENALTY} each time you tap it anyway.`,
    `A missed target costs ${MISS_PENALTY}. Taps in the blank gap between items don't count either way.`,
    `Difficulty multiplier: 80% go ×${GO_SHARE_MULTIPLIER[80]}; shapes ×${SET_MULTIPLIER.shapes}; fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
