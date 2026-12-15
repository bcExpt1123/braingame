import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { CUTOFF_MS, LATE_LIMIT_MS, MAX_TRIAL_POINTS } from './engine';
import type { CatchPointSettings } from './settings';

export const LONG_COVER_MULTIPLIER = 1.2;
export const SPEED_CHANGE_MULTIPLIER = 1.15;

export function difficultyMultiplier(s: CatchPointSettings): number {
  const m = (s.cover === 'long' ? LONG_COVER_MULTIPLIER : 1) * (s.speedChanges ? SPEED_CHANGE_MULTIPLIER : 1);
  return Math.round(m * 100) / 100;
}

export interface CatchPointScoreInput {
  /** Sum of the trial points. */
  points: number;
  /** Presses within the cut-off. */
  hits: number;
  off: number;
  misses: number;
  avgErrorMs: number;
}

/** Score = (sum over trials of 100 × (1 − |error| ÷ 300 ms), 0 beyond 300 ms) × difficulty. */
export function computeScore(settings: CatchPointSettings, input: CatchPointScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    {
      label: 'Timing',
      detail: input.hits ? `${input.hits} on time · average error ${input.avgErrorMs} ms` : 'no presses within the cut-off',
      points: input.points,
    },
  ];
  if (input.off > 0) parts.push({ label: 'Too far off', detail: `${input.off} × 0 (over ${CUTOFF_MS} ms)`, points: 0 });
  if (input.misses > 0) parts.push({ label: 'No press', detail: `${input.misses} × 0`, points: 0 });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: CatchPointSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    points: n('points'),
    hits: n('hits'),
    off: n('off'),
    misses: n('misses'),
    avgErrorMs: n('avgErrorMs'),
  });
}

export function scoringRules(s: CatchPointSettings): string[] {
  return [
    `Each trial is worth up to ${MAX_TRIAL_POINTS} points: all of them for a press right as the ball crosses the line, falling evenly to 0 at ${CUTOFF_MS} ms early or late.`,
    `A press more than ${CUTOFF_MS} ms off scores 0, and so does no press within ${LATE_LIMIT_MS / 1000} s of the crossing.`,
    'Behind the cover the ball keeps the speed it had when it went under. Later trials are faster; with speed changes on, the ball also speeds up or slows down a little while you can see it.',
    `Difficulty multiplier: long cover ×${LONG_COVER_MULTIPLIER}, speed changes ×${SPEED_CHANGE_MULTIPLIER} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
