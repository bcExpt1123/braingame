import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { pct } from './engine';
import type { FaintFindSettings } from './settings';

/** Contrast that scores 0; every halving below it adds POINTS_PER_HALVING. */
export const ZERO_POINT_CONTRAST = 64;
export const POINTS_PER_HALVING = 100;
/** Shorter flashes are harder. */
export const FLASH_MULTIPLIER: Record<number, number> = { 250: 1.2, 500: 1.1, 1000: 1 };

export function difficultyMultiplier(s: FaintFindSettings): number {
  return FLASH_MULTIPLIER[s.flashMs] ?? 1;
}

export function thresholdPoints(thresholdPct: number): number {
  return Math.max(0, Math.round(POINTS_PER_HALVING * Math.log2(ZERO_POINT_CONTRAST / thresholdPct)));
}

/** Score = 100 × log2(64 ÷ threshold %) × flash time multiplier. */
export function computeScore(settings: FaintFindSettings, thresholdPct: number | null): ScoreBreakdown {
  const parts =
    thresholdPct == null || !(thresholdPct > 0)
      ? [{ label: 'Threshold', detail: 'no answers', points: 0 }]
      : [{ label: 'Threshold', detail: `${pct(thresholdPct)} contrast`, points: thresholdPoints(thresholdPct) }];
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Flash time', value: mult } : undefined);
}

export function score(settings: FaintFindSettings, outcome: GameOutcome): ScoreBreakdown {
  const t = Number(outcome.stats.thresholdPct);
  return computeScore(settings, Number.isFinite(t) ? t : null);
}

export function scoringRules(s: FaintFindSettings): string[] {
  return [
    'The score comes from your contrast threshold: the faintest patch you can still find about 7 times in 10.',
    `${POINTS_PER_HALVING} points for every halving of the threshold below ${ZERO_POINT_CONTRAST}%: 300 at 8%, 500 at 2%, 600 at 1%, 700 at 0.5%.`,
    'Two right answers in a row make the next patch fainter; a miss (or no answer within 4 s) makes it stronger. The game ends after the set number of reversals, and the threshold is the average contrast at the reversals, leaving out the first two.',
    `Flash time multiplier: 250 ms ×${FLASH_MULTIPLIER[250]}, 500 ms ×${FLASH_MULTIPLIER[500]}, 1000 ms ×${FLASH_MULTIPLIER[1000]} (this round: ×${difficultyMultiplier(s)}).`,
    'Results depend on the screen, its brightness and the room light: compare only with your own past runs on the same setup.',
  ];
}
