import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { WideViewSettings } from './settings';

export const DISTRACTOR_MULT = 1.3;

/** Points for a fully right trial: 10 + 4000 ÷ flash ms (26 at 250 ms, 50 at 100 ms, 210 at 20 ms). */
export function trialPoints(flashMs: number): number {
  return 10 + Math.round(4000 / Math.max(1, flashMs));
}

export function computeScore(settings: WideViewSettings, input: { points: number; correct: number }): ScoreBreakdown {
  return buildScore(
    [{ label: 'Both answers right', detail: `${input.correct} trials, 10 + 4000 ÷ flash ms each`, points: input.points }],
    settings.distractors ? { label: 'distractors', value: DISTRACTOR_MULT } : undefined,
  );
}

export function score(settings: WideViewSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), correct: n('correct') });
}

export function scoringRules(s: WideViewSettings): string[] {
  return [
    'A trial scores only when both the center symbol and the target spot are right.',
    `It scores 10 + 4000 ÷ the flash time in ms: ${trialPoints(250)} at 250 ms, ${trialPoints(100)} at 100 ms, ${trialPoints(40)} at 40 ms.`,
    s.mode === 'adaptive' ? 'Adaptive: each fully right trial makes the next flash 15% shorter; a miss makes it 25% longer (20–800 ms).' : `Fixed: every flash lasts ${s.flashMs} ms.`,
    `Distractors multiply the total by ${DISTRACTOR_MULT}.`,
  ];
}
