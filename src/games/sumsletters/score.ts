import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { SumLevel, SumsLettersSettings } from './settings';

/** Harder sums leave less room to rehearse the letters. */
export const LEVEL_MULTIPLIER: Record<SumLevel, number> = { easy: 0.8, medium: 1, hard: 1.25 };
/** Less time per sum leaves less room too. */
export const TIME_MULTIPLIER: Record<number, number> = { 3000: 1.2, 5000: 1, 8000: 0.85 };

export const roundMultiplier = (s: SumsLettersSettings) => Math.round((LEVEL_MULTIPLIER[s.sums] ?? 1) * (TIME_MULTIPLIER[s.sumMs] ?? 1) * 100) / 100;

export function computeScore(settings: SumsLettersSettings, input: { lettersRight: number; points: number }): ScoreBreakdown {
  const m = roundMultiplier(settings);
  const bits = [settings.sums !== 'medium' && `${settings.sums} sums ×${LEVEL_MULTIPLIER[settings.sums]}`, settings.sumMs !== 5000 && `${settings.sumMs / 1000} s per sum ×${TIME_MULTIPLIER[settings.sumMs]}`].filter(Boolean);
  return buildScore(
    [{ label: 'Letters in the right spot', detail: `${input.lettersRight}, 5 × set size each, kept in full from 85% of sums right`, points: input.points }],
    m !== 1 ? { label: bits.join(' · '), value: m } : undefined,
  );
}

export function score(settings: SumsLettersSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { lettersRight: n('lettersRight'), points: n('points') });
}

export function scoringRules(s: SumsLettersSettings): string[] {
  return [
    'Each letter recalled in its right spot scores 5 × the set size: 15 in a set of 3, 35 in a set of 7.',
    'Letters count in full when at least 85% of that set’s sums are right; below that they are scaled down (no sums right, no points), so skipping the sums doesn’t pay.',
    'A perfect set with the sums kept up makes the next set one letter longer; half or fewer letters right makes it one shorter.',
    `Sums: easy ×0.8, medium ×1, hard ×1.25. Time per sum: 3 s ×1.2, 5 s ×1, 8 s ×0.85. Yours: ×${roundMultiplier(s)}.`,
  ];
}
