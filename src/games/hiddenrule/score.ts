import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { AttributeCount, HiddenRuleSettings, SwitchAfter } from './settings';

export const POINTS_PER_CORRECT = 20;
/** For each rule worked out (a full run of right sorts). */
export const CATEGORY_BONUS = 40;
export const WRONG_PENALTY = 10;
/** Keeping to the old rule after a change costs more than an ordinary mistake. */
export const PERSEVERATIVE_PENALTY = 30;

export const ATTRIBUTES_MULTIPLIER: Record<AttributeCount, number> = { 2: 0.85, 3: 1 };
/** A shorter run means more changes to catch. */
export const SWITCH_MULTIPLIER: Record<SwitchAfter, number> = { 5: 1.2, 8: 1, 10: 0.9 };

export interface HiddenRuleScoreInput {
  correct: number;
  wrong: number;
  perseverative: number;
  categories: number;
}

export function difficultyMultiplier(s: HiddenRuleSettings): number {
  return Math.round((ATTRIBUTES_MULTIPLIER[s.attributes] ?? 1) * (SWITCH_MULTIPLIER[s.switchAfter] ?? 1) * 100) / 100;
}

/**
 * Score = (20 per right sort + 40 per rule worked out − 30 per sort by the old rule − 10 per other
 * wrong sort) × difficulty (rules in play × how soon the rule changes).
 */
export function computeScore(settings: HiddenRuleSettings, input: HiddenRuleScoreInput): ScoreBreakdown {
  const other = Math.max(0, input.wrong - input.perseverative);
  const parts: ScorePart[] = [{ label: 'Right sorts', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: input.correct * POINTS_PER_CORRECT }];
  if (input.categories > 0) parts.push({ label: 'Rules worked out', detail: `${input.categories} × ${CATEGORY_BONUS}`, points: input.categories * CATEGORY_BONUS });
  if (input.perseverative > 0) {
    parts.push({ label: 'Kept the old rule', detail: `${input.perseverative} × −${PERSEVERATIVE_PENALTY}`, points: -input.perseverative * PERSEVERATIVE_PENALTY });
  }
  if (other > 0) parts.push({ label: 'Other wrong sorts', detail: `${other} × −${WRONG_PENALTY}`, points: -other * WRONG_PENALTY });
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: HiddenRuleSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong'), perseverative: n('perseverative'), categories: n('categories') });
}

export function scoringRules(s: HiddenRuleSettings): string[] {
  return [
    `${POINTS_PER_CORRECT} points for each card sorted by the hidden rule.`,
    `+${CATEGORY_BONUS} each time you work out a rule: ${s.switchAfter - 1}–${s.switchAfter + 1} right in a row, after which the rule changes.`,
    `−${PERSEVERATIVE_PENALTY} for going on sorting by the old rule after a "wrong" has told you it changed, −${WRONG_PENALTY} for any other wrong sort (including the first one after a change, which can't be avoided).`,
    `Difficulty: color and shape only ×${ATTRIBUTES_MULTIPLIER[2]}; rule changes after about 5 ×${SWITCH_MULTIPLIER[5]}, about 10 ×${SWITCH_MULTIPLIER[10]} (this game: ×${difficultyMultiplier(s)}).`,
  ];
}
