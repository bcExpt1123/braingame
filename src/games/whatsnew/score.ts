import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { POINTS_PER_OBJECT } from './engine';
import type { StudyTime, WhatsNewSettings } from './settings';

export const STUDY_MULTIPLIER: Record<StudyTime, number> = { long: 0.8, normal: 1, short: 1.25 };

export interface WhatsNewScoreInput {
  correct: number;
  /** Sum of 10 × scene size over right picks. */
  points: number;
}

/** Score = Σ 10 × objects in the scene over right picks, × study-time multiplier. */
export function computeScore(settings: WhatsNewSettings, input: WhatsNewScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right picks', detail: `${input.correct}, ${POINTS_PER_OBJECT} per object in the scene`, points: input.points }];
  const mult = STUDY_MULTIPLIER[settings.study] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.study} study time`, value: mult } : undefined);
}

export function score(settings: WhatsNewSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), points: n('points') });
}

export function scoringRules(s: WhatsNewSettings): string[] {
  return [
    `A right pick scores ${POINTS_PER_OBJECT} for every object in the scene, the new one included (60 with 6 objects, 200 with 20), so later rounds are worth more.`,
    'A wrong pick or running out of time scores nothing; the new object still stays in the scene.',
    `Study time: long ×${STUDY_MULTIPLIER.long}, normal ×1, short ×${STUDY_MULTIPLIER.short} (this round: ×${STUDY_MULTIPLIER[s.study]}).`,
  ];
}
