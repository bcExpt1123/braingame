import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { BirdWatchSettings } from './settings';

/** Bigger flocks are harder to take in at a glance. */
export const BIRDS_MULTIPLIER: Record<number, number> = { 8: 0.8, 12: 1, 16: 1.15, 24: 1.3 };

export interface BirdWatchScoreInput {
  correct: number;
  /** Sum of the per-spot points (10 + 4000 / flash ms). */
  points: number;
}

export function computeScore(settings: BirdWatchSettings, input: BirdWatchScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Odd bird spotted', detail: `${input.correct}, more at shorter flashes`, points: input.points }];
  const mult = BIRDS_MULTIPLIER[settings.birds] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.birds} birds`, value: mult } : undefined);
}

export function score(settings: BirdWatchSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), points: n('points') });
}

export function scoringRules(s: BirdWatchSettings): string[] {
  return [
    'Each right spot scores 10 + 4000 ÷ the flash time in ms: 20 at 400 ms, 30 at 200 ms, 50 at 100 ms, 90 at 50 ms.',
    'A right spot makes the next flash 15% shorter; a wrong spot or running out of time makes it 25% longer and scores nothing.',
    `Flock size: 8 birds ×${BIRDS_MULTIPLIER[8]}, 12 ×1, 16 ×${BIRDS_MULTIPLIER[16]}, 24 ×${BIRDS_MULTIPLIER[24]} (this round: ×${BIRDS_MULTIPLIER[s.birds] ?? 1}).`,
  ];
}
