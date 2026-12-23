import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { FaceProfilesSettings } from './settings';

export const POINTS_PER_ANSWER = 20;
/** Less study time is harder. */
export const STUDY_MULTIPLIER: Record<number, number> = { 6: 1.25, 10: 1, 15: 0.85 };
/** More people to keep apart is harder: × (1 + 0.1 per person over 3), at least 0.9. */
export const peopleMultiplier = (people: number) => Math.round(Math.max(0.9, 1 + 0.1 * (people - 3)) * 100) / 100;

export const multiplier = (s: FaceProfilesSettings) => Math.round((STUDY_MULTIPLIER[s.studyS] ?? 1) * peopleMultiplier(s.people) * 100) / 100;

export function computeScore(settings: FaceProfilesSettings, input: { correct: number }): ScoreBreakdown {
  const m = multiplier(settings);
  return buildScore(
    [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_ANSWER}`, points: input.correct * POINTS_PER_ANSWER }],
    m !== 1 ? { label: 'People and study time', value: m } : undefined,
  );
}

export function score(settings: FaceProfilesSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { correct: Number(outcome.stats.correct ?? 0) || 0 });
}

export function scoringRules(s: FaceProfilesSettings): string[] {
  return [
    `${POINTS_PER_ANSWER} points for each right answer. There is one question per name and per fact.`,
    `Study time: 6 s ×${STUDY_MULTIPLIER[6]}, 10 s ×${STUDY_MULTIPLIER[10]}, 15 s ×${STUDY_MULTIPLIER[15]}. People: ×${peopleMultiplier(2)} for 2 up to ×${peopleMultiplier(6)} for 6 (this round ×${multiplier(s)}).`,
  ];
}
