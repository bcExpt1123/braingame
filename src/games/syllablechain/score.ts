import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { SetId, SpeedId, SyllableChainSettings } from './settings';

/** Points for one syllable in the right place: 5 × the series length (10 at 2, 50 at 10). */
export const itemPoints = (length: number) => 5 * length;
export const SET_MULTIPLIER: Record<SetId, number> = { open: 1, a: 1.1, close: 1.25 };
export const SPEED_MULTIPLIER: Record<SpeedId, number> = { slow: 0.9, normal: 1, fast: 1.15 };

export const multiplier = (s: SyllableChainSettings) => Math.round((SET_MULTIPLIER[s.set] ?? 1) * (SPEED_MULTIPLIER[s.speed] ?? 1) * 100) / 100;

export function computeScore(settings: SyllableChainSettings, input: { points: number; right: number }): ScoreBreakdown {
  const m = multiplier(settings);
  return buildScore(
    [{ label: 'Syllables in the right place', detail: `${input.right} × 5 × series length`, points: input.points }],
    m !== 1 ? { label: 'Set and speed', value: m } : undefined,
  );
}

export function score(settings: SyllableChainSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), right: n('right') });
}

export function scoringRules(s: SyllableChainSettings): string[] {
  return [
    `Each syllable in its right place scores 5 × the series length: ${itemPoints(3)} in a series of 3, ${itemPoints(6)} in 6.`,
    'A series given back in full makes the next one a syllable longer (up to 10). 10 series per game.',
    `Multiplier: "a" set ×${SET_MULTIPLIER.a}, sound-alikes ×${SET_MULTIPLIER.close}; slow ×${SPEED_MULTIPLIER.slow}, fast ×${SPEED_MULTIPLIER.fast} (this round ×${multiplier(s)}).`,
  ];
}
