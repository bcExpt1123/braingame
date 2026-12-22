import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { EdgeMotionSettings } from './settings';

export const MISS_PENALTY = 5;
export const PATCH_MULTIPLIER: Record<number, number> = { 4: 0.85, 5: 0.9, 6: 1, 8: 1.15 };
export const VIEW_MULTIPLIER: Record<number, number> = { 1000: 0.8, 600: 1, 400: 1.2, 200: 1.4 };

export function difficultyMultiplier(s: EdgeMotionSettings): number {
  return Math.round((PATCH_MULTIPLIER[s.patches] ?? 1) * (VIEW_MULTIPLIER[s.viewMs] ?? 1) * 1000) / 1000;
}

export interface EdgeMotionScoreInput {
  correct: number;
  correctPoints: number;
  wrong: number;
  timeouts: number;
}

export function computeScore(settings: EdgeMotionSettings, input: EdgeMotionScoreInput): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right patches', detail: `${input.correct}, more when far out and close in angle`, points: input.correctPoints }];
  if (input.wrong > 0) parts.push({ label: 'Wrong patches', detail: `${input.wrong} × −${MISS_PENALTY}`, points: -input.wrong * MISS_PENALTY });
  if (input.timeouts > 0) parts.push({ label: 'No answer', detail: `${input.timeouts} × −${MISS_PENALTY}`, points: -input.timeouts * MISS_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Patches × viewing time', value: mult } : undefined);
}

export function score(settings: EdgeMotionSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), correctPoints: n('correctPoints'), wrong: n('wrong'), timeouts: n('timeouts') });
}

export function scoringRules(s: EdgeMotionSettings): string[] {
  return [
    'Each right patch scores 10, + 20 × the distance from the middle (as a share of the half width), + (90° − the angle) ÷ 3. That is 18 at the start and 53 at the hardest level.',
    'Two right in a row move a level up: the patches move further out and the odd one’s angle gets smaller, taking turns. A wrong answer or none moves a level down.',
    `A wrong patch, or no answer within 5 s, costs ${MISS_PENALTY}.`,
    `Patches: 4 ×0.85, 5 ×0.9, 6 ×1, 8 ×1.15. Viewing time: 1000 ms ×0.8, 600 ms ×1, 400 ms ×1.2, 200 ms ×1.4. This round: ×${difficultyMultiplier(s)}.`,
  ];
}
