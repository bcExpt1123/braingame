import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { JOB_POINTS, NAME_POINTS, WRONG_PENALTY } from './engine';
import type { NameTagsSettings, StudyTime } from './settings';

export const STUDY_MULTIPLIER: Record<StudyTime, number> = { long: 0.8, normal: 1, short: 1.25 };

export interface NameTagsScoreInput {
  names: number;
  jobs: number;
  wrong: number;
}

/** Score = (30 × right names + 20 × right jobs − 10 × wrong matches) × study time. */
export function computeScore(settings: NameTagsSettings, input: NameTagsScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right names', detail: `${input.names} × ${NAME_POINTS}`, points: input.names * NAME_POINTS }];
  if (settings.details === 'job') parts.push({ label: 'Right jobs', detail: `${input.jobs} × ${JOB_POINTS}`, points: input.jobs * JOB_POINTS });
  if (input.wrong > 0) parts.push({ label: 'Wrong matches', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  const mult = STUDY_MULTIPLIER[settings.study] ?? 1;
  return buildScore(parts, mult !== 1 ? { label: `${settings.study} study time`, value: mult } : undefined);
}

export function score(settings: NameTagsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { names: n('names'), jobs: n('jobs'), wrong: n('wrong') });
}

export function scoringRules(s: NameTagsSettings): string[] {
  return [
    `${NAME_POINTS} points for each right name${s.details === 'job' ? `, ${JOB_POINTS} for each right job` : ''}.`,
    `−${WRONG_PENALTY} for each wrong match${s.details === 'job' ? ' (name or job)' : ''}.`,
    `Study time: long ×${STUDY_MULTIPLIER.long}, normal ×1, short ×${STUDY_MULTIPLIER.short} (this round: ×${STUDY_MULTIPLIER[s.study]}).`,
  ];
}
