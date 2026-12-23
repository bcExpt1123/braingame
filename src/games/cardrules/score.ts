import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { CardRulesSettings, FeatureSetId, SpeedId, SwitchId } from './settings';

export const POINTS_PER_HIT = 20;
export const POINTS_PER_HOLD = 10;
export const FALSE_PRESS_PENALTY = 20;
export const MISS_PENALTY = 10;

export const SWITCH_MULTIPLIER: Record<SwitchId, number> = { often: 1.2, sometimes: 1, rarely: 0.9 };
export const FEATURE_MULTIPLIER: Record<FeatureSetId, number> = { color: 0.9, 'color-shape': 1, all: 1.15 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.85, normal: 1, fast: 1.25 };

export interface CardRulesScoreInput {
  hits: number;
  correctRejections: number;
  falseAlarms: number;
  misses: number;
}

export function difficultyMultiplier(s: CardRulesSettings): number {
  const m = (SWITCH_MULTIPLIER[s.switchEvery] ?? 1) * (FEATURE_MULTIPLIER[s.features] ?? 1) * (SPEED_MULTIPLIER[s.speed] ?? 1);
  return Math.round(m * 100) / 100;
}

/** Score = (20 × presses on a match + 10 × holds − 20 × false presses − 10 × misses) × difficulty. */
export function computeScore(settings: CardRulesSettings, input: CardRulesScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Right presses', detail: `${input.hits} × ${POINTS_PER_HIT}`, points: input.hits * POINTS_PER_HIT },
    { label: 'Right holds', detail: `${input.correctRejections} × ${POINTS_PER_HOLD}`, points: input.correctRejections * POINTS_PER_HOLD },
  ];
  if (input.falseAlarms) parts.push({ label: 'False presses', detail: `${input.falseAlarms} × −${FALSE_PRESS_PENALTY}`, points: -input.falseAlarms * FALSE_PRESS_PENALTY });
  if (input.misses) parts.push({ label: 'Missed matches', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: CardRulesSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { hits: n('hits'), correctRejections: n('correctRejections'), falseAlarms: n('falseAlarms'), misses: n('misses') });
}

export function scoringRules(s: CardRulesSettings): string[] {
  return [
    `${POINTS_PER_HIT} points for each press on a card that fits the rule, ${POINTS_PER_HOLD} for each card you rightly let pass.`,
    `−${FALSE_PRESS_PENALTY} for each press on a card that doesn't fit, −${MISS_PENALTY} for each matching card you miss. Presses in the gap between cards don't count.`,
    `Difficulty multiplier: rule changes often ×${SWITCH_MULTIPLIER.often}, rarely ×${SWITCH_MULTIPLIER.rarely}; color only ×${FEATURE_MULTIPLIER.color}, color, shape + fill ×${FEATURE_MULTIPLIER.all}; fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
