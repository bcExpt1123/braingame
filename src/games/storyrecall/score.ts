import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { StoryRecallSettings } from './settings';

export const POINTS_PER_DETAIL = 10;
export const DELAY_MULTIPLIER: Record<number, number> = { 0: 1, 30: 1.3, 60: 1.6 };
export const LENGTH_MULTIPLIER = { short: 1, medium: 1.1, long: 1.2 } as const;

export const multiplierFor = (s: StoryRecallSettings) => Math.round((DELAY_MULTIPLIER[s.delayS] ?? 1) * LENGTH_MULTIPLIER[s.length] * 100) / 100;

export function computeScore(settings: StoryRecallSettings, input: { right: number; questions: number }): ScoreBreakdown {
  const right = Math.max(0, input.right);
  const m = multiplierFor(settings);
  return buildScore(
    [{ label: 'Details remembered', detail: `${right}/${input.questions} × ${POINTS_PER_DETAIL}`, points: right * POINTS_PER_DETAIL }],
    m !== 1 ? { label: `${settings.delayS ? `${settings.delayS} s delay, ` : ''}${settings.length} stories`, value: m } : undefined,
  );
}

export function score(settings: StoryRecallSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { right: n('right'), questions: n('questions') });
}

export function scoringRules(s: StoryRecallSettings): string[] {
  return [
    `Each detail you remember scores ${POINTS_PER_DETAIL}.`,
    `Delay: none ×1, 30 s ×1.3, 60 s ×1.6. Length: short ×1, medium ×1.1, long ×1.2. Yours: ×${multiplierFor(s)}.`,
    'Read at your own pace: your reading time is shown but not scored. The sums during the delay are not scored either; they just keep you from rehearsing.',
    s.answer === 'type' ? 'Typed answers: small typos in longer words are forgiven; numbers can be digits or words. Order questions are always picked.' : 'Pick the answer from four. The wrong options are often other details from the same story.',
  ];
}
