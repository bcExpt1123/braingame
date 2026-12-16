import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BASE_POINTS, COHERENCE_POINTS } from './engine';
import type { DriftDotsSettings } from './settings';

export const MISS_PENALTY = 5;
export const DIRECTIONS_MULTIPLIER: Record<number, number> = { 4: 1, 8: 1.3 };
export const VIEW_MULTIPLIER: Record<number, number> = { 2000: 1, 1000: 1.15, 500: 1.3 };

export function difficultyMultiplier(s: DriftDotsSettings): number {
  return Math.round((DIRECTIONS_MULTIPLIER[s.directions] ?? 1) * (VIEW_MULTIPLIER[s.viewMs] ?? 1) * 1000) / 1000;
}

export interface DriftDotsScoreInput {
  correct: number;
  /** Sum of points for right answers (more at lower coherence). */
  correctPoints: number;
  wrong: number;
  timeouts: number;
}

/** Score = (sum over right answers of 10 + 50 × (1 − coherence) − 5 × (wrong + no answer)) × directions × viewing time. */
export function computeScore(settings: DriftDotsSettings, input: DriftDotsScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct}, scored by coherence`, points: input.correctPoints }];
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${MISS_PENALTY}`, points: -input.wrong * MISS_PENALTY });
  if (input.timeouts > 0) parts.push({ label: 'No answer', detail: `${input.timeouts} × −${MISS_PENALTY}`, points: -input.timeouts * MISS_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: DriftDotsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), correctPoints: n('correctPoints'), wrong: n('wrong'), timeouts: n('timeouts') });
}

export function scoringRules(s: DriftDotsSettings): string[] {
  return [
    `Each right answer scores ${BASE_POINTS} + ${COHERENCE_POINTS} × (1 − the share of dots moving together): 35 at 50%, 55 at 10%, 59 at 2%.`,
    'The share drops after two right answers in a row and rises after a wrong one or no answer, so it settles at your threshold.',
    `A wrong answer, or no answer within 5 s, costs ${MISS_PENALTY}.`,
    `× ${DIRECTIONS_MULTIPLIER[8]} for 8 directions; × ${VIEW_MULTIPLIER[1000]} for 1000 ms and × ${VIEW_MULTIPLIER[500]} for 500 ms viewing time (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
