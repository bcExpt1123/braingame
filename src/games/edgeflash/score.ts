import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { EdgeFlashSettings } from './settings';

/** Points for a right pair: 10 + 3000 ÷ flash ms (16 at 500 ms, 30 at 150 ms, 85 at 40 ms). */
export function trialPoints(flashMs: number): number {
  return 10 + Math.round(3000 / Math.max(1, flashMs));
}

/** More cards make the pair harder to find: × cards ÷ 6. */
export const cardMultiplier = (cards: number) => Math.round((cards / 6) * 100) / 100;

export function computeScore(settings: EdgeFlashSettings, input: { points: number; correct: number }): ScoreBreakdown {
  const m = cardMultiplier(settings.cards);
  return buildScore(
    [{ label: 'Pairs found', detail: `${input.correct} trials, 10 + 3000 ÷ flash ms each`, points: input.points }],
    m !== 1 ? { label: `${settings.cards} cards`, value: m } : undefined,
  );
}

export function score(settings: EdgeFlashSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), correct: n('correct') });
}

export function scoringRules(s: EdgeFlashSettings): string[] {
  return [
    'A trial scores when both taps land on the two matching cards.',
    `It scores 10 + 3000 ÷ the flash time in ms: ${trialPoints(500)} at 500 ms, ${trialPoints(150)} at 150 ms, ${trialPoints(40)} at 40 ms.`,
    'The flash adapts: 15% shorter after a right pair, 20% longer after a miss (40–1500 ms).',
    `Card multiplier: × cards ÷ 6 (this round ×${cardMultiplier(s.cards)}). The summary reports the final flash time.`,
  ];
}
