import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { STREAK_STEP } from './engine';
import { isTimed, lengthOf, type SwitchRate, type TwoRulesSettings } from './settings';

export const POINTS_PER_CORRECT = 30;
export const STREAK_BONUS = 20;
export const WRONG_PENALTY = 30;
/** Smaller than a wrong answer, so waiting it out is never better than an answer you are sure of. */
export const MISS_PENALTY = 15;
/** Par median time of right answers for a card round, ms. */
export const PAR_RT_MS = 1000;

export const SWITCH_MULTIPLIER: Record<SwitchRate, number> = { 25: 0.9, 50: 1, 75: 1.15 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Accuracy from which the full speed bonus is paid; at 50% (coin flips) there is none. */
export const FULL_BONUS_ACCURACY = 0.9;

/**
 * Share of the speed bonus that is paid: 0 at chance (50%) rising to 1 at 90% right, so pressing at
 * random the moment each card appears earns nothing for speed. Slow penalties are always paid in full.
 */
export function bonusShare(correct: number, answered: number): number {
  if (answered <= 0) return 0;
  // Whole percent, so 70% right is exactly half and not 49.999…%.
  return Math.round(clamp((correct / answered - 0.5) / (FULL_BONUS_ACCURACY - 0.5), 0, 1) * 100) / 100;
}

export interface TwoRulesScoreInput {
  correct: number;
  wrong: number;
  misses: number;
  streakBonuses: number;
  medianRtMs: number;
  /** The round ran to its end (not stopped). */
  won: boolean;
}

/** Timed rounds are scaled to a minute; card rounds are not. */
export function perMinuteFactor(s: TwoRulesSettings): number {
  return isTimed(s) ? 60 / lengthOf(s.length).sec : 1;
}

export function roundMultiplier(s: TwoRulesSettings): number {
  return Math.round(perMinuteFactor(s) * (SWITCH_MULTIPLIER[s.switchPct] ?? 1) * 100) / 100;
}

function multiplierLabel(s: TwoRulesSettings): string {
  const bits: string[] = [];
  if (perMinuteFactor(s) !== 1) bits.push(`per minute (${lengthOf(s.length).sec} s round)`);
  if ((SWITCH_MULTIPLIER[s.switchPct] ?? 1) !== 1) bits.push(`${s.switchPct}% switches ×${SWITCH_MULTIPLIER[s.switchPct]}`);
  return bits.join(' · ');
}

/**
 * Score = (30 per right answer + 20 per 5 in a row [+ speed bonus on card rounds] − 30 per wrong
 * answer − 15 per miss) × switch-rate multiplier [× 60 / length on timed rounds].
 * In a timed round speed already shows in how many cards you answer, so there is no speed bonus.
 */
export function computeScore(settings: TwoRulesSettings, input: TwoRulesScoreInput): ScoreBreakdown {
  const base = input.correct * POINTS_PER_CORRECT;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${input.correct} × ${POINTS_PER_CORRECT}`, points: base }];
  if (input.streakBonuses > 0) parts.push({ label: 'Streak bonus', detail: `${input.streakBonuses} × ${STREAK_STEP} in a row`, points: input.streakBonuses * STREAK_BONUS });
  if (!isTimed(settings) && input.won && input.correct > 0) {
    const raw = clamp((PAR_RT_MS - input.medianRtMs) / PAR_RT_MS, -0.5, 1);
    const share = bonusShare(input.correct, input.correct + input.wrong + input.misses);
    const ratio = raw > 0 ? raw * share : raw;
    const detail = `median ${input.medianRtMs} ms vs par ${PAR_RT_MS} ms${raw > 0 && share < 1 ? ` · ${Math.round(share * 100)}% for accuracy` : ''}`;
    if (ratio !== 0 || raw <= 0) parts.push({ label: raw >= 0 ? 'Speed bonus' : 'Slow penalty', detail, points: Math.round(base * ratio) });
  }
  if (input.wrong > 0) parts.push({ label: 'Wrong answers', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  if (input.misses > 0) parts.push({ label: 'Too slow', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  const mult = roundMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: multiplierLabel(settings), value: mult } : undefined);
}

export function score(settings: TwoRulesSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    correct: n('correct'),
    wrong: n('wrong'),
    misses: n('misses'),
    streakBonuses: n('streakBonuses'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: TwoRulesSettings): string[] {
  const rules = [
    `${POINTS_PER_CORRECT} points for each right answer.`,
    `Streak: +${STREAK_BONUS} every time you reach ${STREAK_STEP}, ${STREAK_STEP * 2}, ${STREAK_STEP * 3}… right answers in a row.`,
  ];
  if (isTimed(s)) {
    rules.push(`Timed round: speed shows in how many cards you answer. The total is scaled to a 60 s round (this round ×${Math.round(perMinuteFactor(s) * 100) / 100}).`);
  } else {
    rules.push(
      `Speed: par is a median of ${PAR_RT_MS} ms per right answer. Faster earns up to +100% of those points; slower costs up to −50%. The bonus is paid in full from ${FULL_BONUS_ACCURACY * 100}% right and shrinks to nothing at 50%, so guessing fast doesn't pay.`,
    );
  }
  rules.push(
    `−${WRONG_PENALTY} for each wrong answer, and −${MISS_PENALTY} when a card's time runs out with no answer.`,
    `Switch multiplier: 75% switches ×${SWITCH_MULTIPLIER[75]}, 25% ×${SWITCH_MULTIPLIER[25]} (this round: ×${roundMultiplier(s)} in all).`,
  );
  return rules;
}
