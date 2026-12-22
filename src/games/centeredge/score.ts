import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { CenterEdgeSettings } from './settings';

export const DISTRACTOR_MULT = 1.25;

/** Points for a fully right trial: 10 + 3000 ÷ flash ms (22 at 250 ms, 40 at 100 ms, 104 at 32 ms). */
export function trialPoints(flashMs: number): number {
  return 10 + Math.round(3000 / Math.max(1, flashMs));
}

export function computeScore(settings: CenterEdgeSettings, input: { points: number; correct: number }): ScoreBreakdown {
  return buildScore(
    [{ label: 'Vehicle and sign right', detail: `${input.correct} trials, 10 + 3000 ÷ flash ms each`, points: input.points }],
    settings.distractors ? { label: 'distractors', value: DISTRACTOR_MULT } : undefined,
  );
}

export function score(settings: CenterEdgeSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { points: n('points'), correct: n('correct') });
}

export function scoringRules(s: CenterEdgeSettings): string[] {
  return [
    'A trial scores only when both the vehicle and the sign spot are right.',
    `It scores 10 + 3000 ÷ the flash time in ms: ${trialPoints(250)} at 250 ms, ${trialPoints(100)} at 100 ms, ${trialPoints(32)} at 32 ms.`,
    'The flash time adapts: two fully right trials in a row step it shorter, any mistake steps it longer (500 down to 32 ms).',
    `With distractors on, grey signs join once the flash is 200 ms or shorter, two more at each step; the total is multiplied by ${DISTRACTOR_MULT}${s.distractors ? '' : ' (off this round)'}.`,
    'The summary reports the final flash time and the threshold (median of the last turning points).',
  ];
}
