import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { POINTS } from './engine';
import type { QuickSpotSettings, Speed } from './settings';

export const SPEED_MULTIPLIER: Record<Speed, number> = { slow: 0.8, normal: 1, fast: 1.3 };

export function computeScore(settings: QuickSpotSettings, input: { correct: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS}`, points: input.correct * POINTS }];
  const mult = SPEED_MULTIPLIER[settings.speed] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.speed} scroll`, value: mult } : undefined);
}

export function score(settings: QuickSpotSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { correct: Number(outcome.stats.correct ?? 0) || 0 });
}

export function scoringRules(s: QuickSpotSettings): string[] {
  return [
    `${POINTS} points for each right answer. A wrong answer or running out of time scores nothing.`,
    `Scroll speed: slow ×${SPEED_MULTIPLIER.slow}, normal ×1, fast ×${SPEED_MULTIPLIER.fast} (this round: ×${SPEED_MULTIPLIER[s.speed]}).`,
  ];
}
