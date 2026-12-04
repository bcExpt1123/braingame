import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { SpeedId, SteppingSettings } from './settings';

/** Each hop of a completed path earns this × the path's length, so a path of L earns 5 × L². */
export const POINTS_PER_HOP_PER_LENGTH = 5;
/** Each right tap of a path that ended with a mistake. */
export const PARTIAL_HOP_POINTS = 5;

export const ORDER_MULTIPLIER = { forward: 1, reverse: 1.3 } as const;
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.9, normal: 1, fast: 1.15 };
/** More stones: more places the hopper could have gone. */
export const STONES_MULTIPLIER: Record<number, number> = { 6: 0.85, 8: 0.95, 10: 1, 12: 1.05, 14: 1.1, 16: 1.15 };

export const pathPoints = (length: number) => POINTS_PER_HOP_PER_LENGTH * length * length;

export interface SteppingScoreInput {
  completed: number;
  /** Σ pathPoints over completed paths. */
  pathPoints: number;
  /** Σ length over completed paths. */
  completedHops: number;
  partialHops: number;
}

export function difficultyMultiplier(s: SteppingSettings): number {
  const m = ORDER_MULTIPLIER[s.order] * (SPEED_MULTIPLIER[s.speed] ?? 1) * (STONES_MULTIPLIER[s.stones] ?? 1);
  return Math.round(m * 100) / 100;
}

/** Score = (5 × L² per completed path of L + 5 per right tap of the other paths) × difficulty multiplier. */
export function computeScore(settings: SteppingSettings, input: SteppingScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    {
      label: 'Paths completed',
      detail: `${input.completed} ${input.completed === 1 ? 'path' : 'paths'}, ${input.completedHops} hops × ${POINTS_PER_HOP_PER_LENGTH} × length`,
      points: input.pathPoints,
    },
  ];
  if (input.partialHops > 0) {
    parts.push({ label: 'Hops before a slip', detail: `${input.partialHops} × ${PARTIAL_HOP_POINTS}`, points: input.partialHops * PARTIAL_HOP_POINTS });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: SteppingSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    completed: n('completed'),
    pathPoints: n('pathPoints'),
    completedHops: n('completedHops'),
    partialHops: n('partialHops'),
  });
}

export function scoringRules(s: SteppingSettings): string[] {
  return [
    `Each hop of a path you retrace earns ${POINTS_PER_HOP_PER_LENGTH} × the path's length, so longer paths are worth much more: 3 hops earn ${pathPoints(3)}, 6 hops earn ${pathPoints(6)}.`,
    `A wrong tap ends the path; the hops you got right before it earn ${PARTIAL_HOP_POINTS} each. The next path is a hop shorter (a completed path makes it a hop longer).`,
    `Difficulty multiplier: reverse ×${ORDER_MULTIPLIER.reverse}; fast ×${SPEED_MULTIPLIER.fast}, slow ×${SPEED_MULTIPLIER.slow}; 6 stones ×${STONES_MULTIPLIER[6]} up to 16 stones ×${STONES_MULTIPLIER[16]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
