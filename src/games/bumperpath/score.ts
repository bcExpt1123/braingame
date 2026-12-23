import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { previewLabel, type BumperPathSettings } from './settings';

/** A shorter look is harder to remember. */
export const PREVIEW_MULTIPLIER: Record<number, number> = { 2000: 1.25, 4000: 1, 6000: 0.85 };

export function computeScore(settings: BumperPathSettings, input: { correct: number; rounds: number; points: number }): ScoreBreakdown {
  const m = PREVIEW_MULTIPLIER[settings.previewMs] ?? 1;
  return buildScore(
    [{ label: 'Right exits', detail: `${input.correct} of ${input.rounds}, 10 + 5 per bumper + 5 per bounce each`, points: input.points }],
    m !== 1 ? { label: `${previewLabel(settings.previewMs)} look`, value: m } : undefined,
  );
}

export function score(settings: BumperPathSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), rounds: n('rounds'), points: n('points') });
}

export function scoringRules(s: BumperPathSettings): string[] {
  return [
    `Each right exit scores 10 + 5 per bumper on the board + 5 per bounce on the ball's path. With ${s.bumpers} bumpers: ${10 + 5 * s.bumpers} + 5 per bounce.`,
    'A wrong exit scores nothing; the true path is shown either way.',
    `Look time: 2 s ×${PREVIEW_MULTIPLIER[2000]}, 4 s ×1, 6 s ×${PREVIEW_MULTIPLIER[6000]}. Yours: ×${PREVIEW_MULTIPLIER[s.previewMs] ?? 1}.`,
  ];
}
