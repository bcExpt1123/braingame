import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { LEVEL_POINTS } from './engine';
import type { ConvQuizSettings, ShowMode } from './settings';

/** Audio only is harder: nothing to read, every line heard once unless replayed. */
export const SHOW_MULTIPLIER: Record<ShowMode, number> = { text: 1, both: 1, audio: 1.25 };

export function computeScore(settings: ConvQuizSettings, input: { correct: number; points: number; mode?: ShowMode }): ScoreBreakdown {
  // `mode` is what was really played: without speech synthesis the audio modes fall back to text.
  const mult = SHOW_MULTIPLIER[input.mode ?? settings.show] ?? 1;
  return buildScore(
    [{ label: 'Right answers', detail: `${input.correct} right`, points: Math.max(0, Math.round(input.points)) }],
    mult !== 1 ? { label: 'Audio only', value: mult } : undefined,
  );
}

export function score(settings: ConvQuizSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  const mode = outcome.stats.mode;
  return computeScore(settings, { correct: n('correct'), points: n('points'), mode: mode === 'text' || mode === 'both' || mode === 'audio' ? mode : undefined });
}

export function scoringRules(s: ConvQuizSettings): string[] {
  return [
    `Each right answer scores by the conversation’s level: easy ${LEVEL_POINTS.easy}, medium ${LEVEL_POINTS.medium}, hard ${LEVEL_POINTS.hard}. A wrong answer scores nothing.`,
    `Audio only ×${SHOW_MULTIPLIER.audio}; transcript, with or without audio, ×1 (this round: ×${SHOW_MULTIPLIER[s.show]}).`,
    'The transcript is hidden while you answer, so listen or read closely first. In the audio modes you can replay the conversation before the questions.',
  ];
}
