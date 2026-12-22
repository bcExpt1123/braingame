import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { Contrast, RippleSweepsSettings } from './settings';

export const CONTRAST_MULTIPLIER: Record<Contrast, number> = { high: 1, medium: 1.15, low: 1.3 };

export function computeScore(settings: RippleSweepsSettings, input: { correct: number; points: number }): ScoreBreakdown {
  const mult = CONTRAST_MULTIPLIER[settings.contrast] ?? 1;
  return buildScore([{ label: 'Right answers', detail: `${input.correct}, more at shorter durations`, points: input.points }], mult !== 1 ? { label: `${settings.contrast} contrast`, value: mult } : undefined);
}

export function score(settings: RippleSweepsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), points: n('points') });
}

export function scoringRules(s: RippleSweepsSettings): string[] {
  return [
    'Each right answer scores 10 + 4000 ÷ the pattern duration in ms: 26 at 250 ms, 50 at 100 ms, 143 at 30 ms.',
    'A right answer makes the next patterns 15% shorter; a wrong answer or running out of time makes them 25% longer (30–800 ms) and scores nothing.',
    `Contrast: high ×1, medium ×${CONTRAST_MULTIPLIER.medium}, low ×${CONTRAST_MULTIPLIER.low} (this round: ×${CONTRAST_MULTIPLIER[s.contrast]}).`,
  ];
}
