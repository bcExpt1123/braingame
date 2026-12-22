import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { PERFECT_BONUS, POINTS_PER_WORD } from './engine';
import { limitText, type WordScaleSettings } from './settings';

export const LIMIT_MULTIPLIER: Record<number, number> = { 0: 1, 30: 1.1, 15: 1.25 };

export function difficultyMultiplier(s: WordScaleSettings): number {
  return LIMIT_MULTIPLIER[s.limitSec] ?? 1;
}

export interface WordScaleScoreInput {
  rightPlaces: number;
  perfect: number;
}

/** Score = (10 per word in its right place + 30 per fully right scale) × time-limit multiplier. */
export function computeScore(settings: WordScaleSettings, input: WordScaleScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Words in place', detail: `${input.rightPlaces} × ${POINTS_PER_WORD}`, points: input.rightPlaces * POINTS_PER_WORD }];
  if (input.perfect > 0) parts.push({ label: 'Perfect scales', detail: `${input.perfect} × ${PERFECT_BONUS}`, points: input.perfect * PERFECT_BONUS });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: `${limitText(settings.limitSec)} per puzzle`, value: mult } : undefined);
}

export function score(settings: WordScaleSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { rightPlaces: n('rightPlaces'), perfect: n('perfect') });
}

export function scoringRules(s: WordScaleSettings): string[] {
  return [
    `${POINTS_PER_WORD} points for each word in its right place (partial credit).`,
    `+${PERFECT_BONUS} for each scale put fully in order.`,
    'When time runs out, the words placed so far are checked; empty places score nothing.',
    `Time limit: 30 s ×${LIMIT_MULTIPLIER[30]}, 15 s ×${LIMIT_MULTIPLIER[15]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
