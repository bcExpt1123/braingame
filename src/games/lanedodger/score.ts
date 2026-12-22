import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { NEAR_MISS_MS, STUMBLE_MS } from './engine';
import type { LaneDodgerSettings } from './settings';

export const NEAR_MISS_POINTS = 10;
export const HIT_PENALTY = 30;
export const LANES_MULTIPLIER: Record<number, number> = { 3: 1, 4: 1.1, 5: 1.2 };

export interface LaneDodgerScoreInput {
  meters: number;
  nearMisses: number;
  hits: number;
}

/** Score = (1 per meter + 10 per near miss − 30 per hit) × lanes. Faster starts cover more meters by themselves. */
export function computeScore(settings: LaneDodgerSettings, input: LaneDodgerScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Distance', detail: `${input.meters} m`, points: input.meters }];
  if (input.nearMisses > 0) {
    parts.push({ label: 'Near misses', detail: `${input.nearMisses} × ${NEAR_MISS_POINTS}`, points: input.nearMisses * NEAR_MISS_POINTS });
  }
  if (input.hits > 0) parts.push({ label: 'Hits', detail: `${input.hits} × −${HIT_PENALTY}`, points: -input.hits * HIT_PENALTY });
  const mult = LANES_MULTIPLIER[settings.lanes] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.lanes} lanes`, value: mult } : undefined);
}

export function score(settings: LaneDodgerSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { meters: n('meters'), nearMisses: n('nearMisses'), hits: n('hits') });
}

export function scoringRules(s: LaneDodgerSettings): string[] {
  return [
    '1 point for every meter you run. The track speeds up to twice the starting speed, so later seconds are worth more.',
    `Near miss: +${NEAR_MISS_POINTS} for leaving a blocked lane with ${NEAR_MISS_MS} ms or less to spare, if you get past that row untouched. Hopping into a lane and straight back out doesn't count.`,
    `Each hit costs ${HIT_PENALTY}, and you stumble for ${STUMBLE_MS / 1000} s in which no distance counts (nothing can hit you then).`,
    `Lanes multiplier: 3 ×${LANES_MULTIPLIER[3]}, 4 ×${LANES_MULTIPLIER[4]}, 5 ×${LANES_MULTIPLIER[5]} (this run: ×${LANES_MULTIPLIER[s.lanes] ?? 1}).`,
  ];
}
