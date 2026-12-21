import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { DriveSpotSettings, Frequency, Speed } from './settings';

export const CATCH_POINTS = 15;
export const WRONG_PENALTY = 10;
export const EXIT_PENALTY = 5;
export const SPEED_MULTIPLIER: Record<Speed, number> = { slow: 1, medium: 1.2, fast: 1.4 };
export const FREQUENCY_MULTIPLIER: Record<Frequency, number> = { low: 1, medium: 1.1, high: 1.25 };

/** With reduced motion the speed is capped, so the speed multiplier is ×1. */
export function difficultyMultiplier(s: DriveSpotSettings, capped = false): number {
  const sp = capped ? 1 : (SPEED_MULTIPLIER[s.speed] ?? 1);
  return Math.round(sp * (FREQUENCY_MULTIPLIER[s.frequency] ?? 1) * 1000) / 1000;
}

export interface DriveSpotScoreInput {
  caught: number;
  /** Share of time on the road, %. */
  onRoadPct: number;
  wrong: number;
  exits: number;
  capped?: boolean;
}

/** Score = (15 per sign caught + on-road % − 10 per wrong tap − 5 per time off the road) × speed × sign frequency. */
export function computeScore(settings: DriveSpotSettings, input: DriveSpotScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [
    { label: 'Signs caught', detail: `${input.caught} × ${CATCH_POINTS}`, points: input.caught * CATCH_POINTS },
    { label: 'Driving', detail: `${input.onRoadPct}% of the time on the road`, points: Math.round(input.onRoadPct) },
  ];
  if (input.wrong > 0) parts.push({ label: 'Wrong taps', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  if (input.exits > 0) parts.push({ label: 'Off the road', detail: `${input.exits} × −${EXIT_PENALTY}`, points: -input.exits * EXIT_PENALTY });
  const mult = difficultyMultiplier(settings, input.capped);
  return buildScore(parts, mult !== 1 ? { label: input.capped ? 'Sign frequency (speed capped)' : 'Speed × sign frequency', value: mult } : undefined);
}

export function score(settings: DriveSpotSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    caught: n('caught'),
    onRoadPct: n('onRoadPct'),
    wrong: n('wrong'),
    exits: n('exits'),
    capped: outcome.stats.speedCapped === 'yes',
  });
}

export function scoringRules(s: DriveSpotSettings): string[] {
  return [
    `${CATCH_POINTS} points for every sign that matches the target and is tapped before it goes by. A missed one scores 0.`,
    'Driving: + the share of time you kept the car on the road (up to 100).',
    `Tapping a sign that doesn't match costs ${WRONG_PENALTY}; every time you leave the road costs ${EXIT_PENALTY}.`,
    `Speed multiplier: slow ×${SPEED_MULTIPLIER.slow}, medium ×${SPEED_MULTIPLIER.medium}, fast ×${SPEED_MULTIPLIER.fast} (×1 when reduced motion caps the speed). Sign multiplier: few ×${FREQUENCY_MULTIPLIER.low}, some ×${FREQUENCY_MULTIPLIER.medium}, many ×${FREQUENCY_MULTIPLIER.high} (this drive: ×${difficultyMultiplier(s)}).`,
  ];
}
