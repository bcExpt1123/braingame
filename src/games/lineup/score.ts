import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { MIN_OFFSET } from './engine';
import type { LineUpSettings } from './settings';

/** Score = 400 ÷ threshold in screen px: 100 at 4 px, 400 at 1 px, 1600 at 0.25 px. */
export const THRESHOLD_POINTS = 400;
export const DISPLAY_MULTIPLIER: Record<number, number> = { 0: 1, 500: 1.15, 200: 1.3 };

export function difficultyMultiplier(s: LineUpSettings): number {
  return DISPLAY_MULTIPLIER[s.displayMs] ?? 1;
}

export interface LineUpScoreInput {
  correct: number;
  /** Threshold shift, screen px. */
  thresholdPx: number;
}

export function computeScore(settings: LineUpSettings, input: LineUpScoreInput): ScoreBreakdown {
  const t = Math.max(MIN_OFFSET, input.thresholdPx);
  const points = input.correct > 0 && Number.isFinite(t) ? Math.round(THRESHOLD_POINTS / t) : 0;
  const parts: ScorePart[] = [{ label: 'Threshold', detail: input.correct > 0 ? `${THRESHOLD_POINTS} ÷ ${t} px` : 'no right answers', points }];
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Display time', value: mult } : undefined);
}

export function score(settings: LineUpSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), thresholdPx: n('thresholdPx') });
}

export function scoringRules(s: LineUpSettings): string[] {
  return [
    'The shift gets smaller after three right answers in a row and bigger after a wrong answer (or no answer), so it settles at the smallest shift you get right consistently: your threshold.',
    `Score = ${THRESHOLD_POINTS} ÷ your threshold in screen pixels: 100 at 4 px, 400 at 1 px, 1600 at 0.25 px.`,
    `Display time multiplier: unlimited ×1, 500 ms ×${DISPLAY_MULTIPLIER[500]}, 200 ms ×${DISPLAY_MULTIPLIER[200]} (this round: ×${difficultyMultiplier(s)}).`,
    'Results depend on the screen (pixel size, sharpness, distance): compare only against your own past runs on the same screen.',
  ];
}
