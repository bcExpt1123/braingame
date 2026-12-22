import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { SpeedId, SweepOrderSettings } from './settings';

/** Points for one pattern in the right place: 5 × the sequence length (10 at 2, 40 at 8). */
export const placePoints = (length: number) => 5 * length;
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.85, normal: 1, fast: 1.2 };

export function computeScore(settings: SweepOrderSettings, input: { points: number; placedRight: number }): ScoreBreakdown {
  const m = SPEED_MULTIPLIER[settings.speed] ?? 1;
  return buildScore(
    [{ label: 'Patterns in the right place', detail: `${input.placedRight} × 5 × sequence length`, points: input.points }],
    m !== 1 ? { label: `${settings.speed} speed`, value: m } : undefined,
  );
}

export function score(settings: SweepOrderSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), placedRight: n('placedRight') });
}

export function scoringRules(s: SweepOrderSettings): string[] {
  return [
    `Each pattern in its right place scores 5 × the sequence length: ${placePoints(2)} in a sequence of 2, ${placePoints(5)} in 5, ${placePoints(8)} in 8.`,
    s.adaptive ? 'Adaptive length: a fully right round adds a pattern; fewer than half right takes one away (2–8).' : `Every round has ${s.length} patterns.`,
    `Speed multiplier: slow ×${SPEED_MULTIPLIER.slow}, fast ×${SPEED_MULTIPLIER.fast} (this round ×${SPEED_MULTIPLIER[s.speed]}).`,
  ];
}
