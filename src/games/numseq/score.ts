import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { NumSeqSettings, PatternSet } from './settings';

/** Points for a right answer: a base plus a bonus per level (levels 1–4 → 50–80). */
export const BASE_POINTS = 40;
export const POINTS_PER_LEVEL = 10;
export const WRONG_PENALTY = 25;
/** Par median time for a right answer, ms. Spotting a rule takes thought, so this is generous. */
export const PAR_RT_MS = 8000;
export const PATTERN_MULTIPLIER: Record<PatternSet, number> = { basic: 1, all: 1.2 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export interface NumSeqScoreInput {
  correct: number;
  errors: number;
  /** Σ level over right answers. */
  levelSum: number;
  medianRtMs: number;
  won: boolean;
}

/**
 * Score = (Σ (40 + 10 × level) over right answers + speed bonus − 25 × wrong) × pattern multiplier.
 * Speed bonus = answer points × (8 s − median time) / 8 s, between −50% and +100%, for a finished game.
 */
export function computeScore(settings: NumSeqSettings, input: NumSeqScoreInput): ScoreBreakdown {
  const base = input.correct * BASE_POINTS + input.levelSum * POINTS_PER_LEVEL;
  const parts: ScorePart[] = [
    { label: 'Right answers', detail: `${input.correct} × ${BASE_POINTS} + ${POINTS_PER_LEVEL} × level`, points: base },
  ];
  if (input.won && input.correct > 0) {
    const ratio = clamp((PAR_RT_MS - input.medianRtMs) / PAR_RT_MS, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `median ${(input.medianRtMs / 1000).toFixed(1)} s vs par ${PAR_RT_MS / 1000} s`,
      points: Math.round(base * ratio),
    });
  }
  if (input.errors > 0) {
    parts.push({ label: 'Wrong answers', detail: `${input.errors} × −${WRONG_PENALTY}`, points: -input.errors * WRONG_PENALTY });
  }
  const mult = PATTERN_MULTIPLIER[settings.patterns];
  return buildScore(parts, mult !== 1 ? { label: 'All patterns', value: mult } : undefined);
}

export function score(settings: NumSeqSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    correct: n('correct'),
    errors: n('errors'),
    levelSum: n('levelSum'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: NumSeqSettings): string[] {
  return [
    `A right answer earns ${BASE_POINTS} points plus ${POINTS_PER_LEVEL} per level. Puzzles go from level 1 to 4 as the game goes on (bigger numbers and steps), so they are worth ${BASE_POINTS + POINTS_PER_LEVEL} to ${BASE_POINTS + 4 * POINTS_PER_LEVEL}.`,
    `Speed: par is a median of ${PAR_RT_MS / 1000} s per right answer. Faster earns up to +100% of those points; slower costs up to −50%.`,
    `Each wrong answer costs ${WRONG_PENALTY} points. After every answer you see the rule.`,
    `All patterns ×${PATTERN_MULTIPLIER.all} (this game: ×${PATTERN_MULTIPLIER[s.patterns]}).`,
  ];
}
