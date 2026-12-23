import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { WordSpanSettings } from './settings';

export const POINTS_PER_RIGHT = 10;
/** Extra points per right answer for each letter width of gap. */
export const POINTS_PER_GAP = 2;
export const FLASH_MULTIPLIER: Record<number, number> = { 80: 1.3, 120: 1.15, 160: 1, 200: 0.85 };
export const QUESTION_MULTIPLIER = { same: 1, which: 1.25 } as const;

export const multiplierFor = (s: WordSpanSettings) => Math.round((FLASH_MULTIPLIER[s.flashMs] ?? 1) * QUESTION_MULTIPLIER[s.question] * 100) / 100;

export function computeScore(settings: WordSpanSettings, input: { right: number; gapSum: number }): ScoreBreakdown {
  const right = Math.max(0, input.right);
  const gapSum = Math.max(0, input.gapSum);
  const m = multiplierFor(settings);
  return buildScore(
    [
      { label: 'Right answers', detail: `${right} × ${POINTS_PER_RIGHT}`, points: right * POINTS_PER_RIGHT },
      { label: 'Gap width', detail: `${gapSum} letter widths × ${POINTS_PER_GAP}`, points: gapSum * POINTS_PER_GAP },
    ],
    m !== 1 ? { label: `${settings.flashMs} ms${settings.question === 'which' ? ', which words' : ''}`, value: m } : undefined,
  );
}

export function score(settings: WordSpanSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { right: n('right'), gapSum: n('gapSum') });
}

export function scoringRules(s: WordSpanSettings): string[] {
  return [
    `Each right answer scores ${POINTS_PER_RIGHT}, plus ${POINTS_PER_GAP} for every letter width of gap between the words. A right answer at a gap of 15 scores ${POINTS_PER_RIGHT + 15 * POINTS_PER_GAP}.`,
    'Two right in a row widen the gap one step; a wrong answer narrows it one step. The gap never grows wider than your screen allows.',
    `Flash time: 80 ms ×1.3, 120 ms ×1.15, 160 ms ×1, 200 ms ×0.85. "Which words" ×1.25. Yours: ×${multiplierFor(s)}.`,
    'The end screen shows the widest gap you read reliably: 2 of 3 right over at least 3 flashes at that gap or wider.',
  ];
}
