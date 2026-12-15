import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { ReactionSettings } from './settings';

export const POINTS_PER_HIT = 30;
export const FALSE_START_PENALTY = 20;
export const WRONG_PENALTY = 30;
export const MISS_PENALTY = 10;

/**
 * Par median reaction time, ms. More lights take longer to tell apart (Hick's law), so par rises
 * with the number of lights.
 */
export const PAR_SIMPLE_MS = 300;
export const PAR_CHOICE_MS: Record<number, number> = { 2: 400, 3: 450, 4: 500 };
export const CHOICE_MULTIPLIER: Record<number, number> = { 2: 1.1, 3: 1.2, 4: 1.3 };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function parMs(s: ReactionSettings): number {
  return s.mode === 'simple' ? PAR_SIMPLE_MS : (PAR_CHOICE_MS[s.choices] ?? 500);
}

export function difficultyMultiplier(s: ReactionSettings): number {
  return s.mode === 'simple' ? 1 : (CHOICE_MULTIPLIER[s.choices] ?? 1);
}

export interface ReactionScoreInput {
  hits: number;
  wrong: number;
  misses: number;
  falseStarts: number;
  medianRtMs: number;
  won: boolean;
}

/**
 * Score = (30 × hits + speed bonus − 20 × false starts − 30 × wrong − 10 × misses) × difficulty.
 * Speed bonus = hit points × (par − median) / par, between −50% and +100%, for a finished round.
 */
export function computeScore(settings: ReactionSettings, input: ReactionScoreInput): ScoreBreakdown {
  const hitPoints = input.hits * POINTS_PER_HIT;
  const parts: ScorePart[] = [{ label: 'Right presses', detail: `${input.hits} × ${POINTS_PER_HIT}`, points: hitPoints }];
  const par = parMs(settings);
  if (input.won && input.hits > 0) {
    const ratio = clamp((par - input.medianRtMs) / par, -0.5, 1);
    parts.push({
      label: ratio >= 0 ? 'Speed bonus' : 'Slow penalty',
      detail: `median ${input.medianRtMs} ms vs par ${par} ms`,
      points: Math.round(hitPoints * ratio),
    });
  }
  if (input.falseStarts > 0) {
    parts.push({ label: 'False starts', detail: `${input.falseStarts} × −${FALSE_START_PENALTY}`, points: -input.falseStarts * FALSE_START_PENALTY });
  }
  if (input.wrong > 0) {
    parts.push({ label: 'Wrong lights', detail: `${input.wrong} × −${WRONG_PENALTY}`, points: -input.wrong * WRONG_PENALTY });
  }
  if (input.misses > 0) {
    parts.push({ label: 'Missed', detail: `${input.misses} × −${MISS_PENALTY}`, points: -input.misses * MISS_PENALTY });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: ReactionSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, {
    hits: n('hits'),
    wrong: n('wrong'),
    misses: n('misses'),
    falseStarts: n('falseStarts'),
    medianRtMs: n('medianRtMs'),
    won: outcome.result === 'won',
  });
}

export function scoringRules(s: ReactionSettings): string[] {
  return [
    `${POINTS_PER_HIT} points for each press on the right light.`,
    `Speed: par is a median of ${PAR_SIMPLE_MS} ms with one light, ${PAR_CHOICE_MS[2]} / ${PAR_CHOICE_MS[3]} / ${PAR_CHOICE_MS[4]} ms with 2 / 3 / 4. Faster earns up to +100% of the press points; slower costs up to −50%.`,
    `A false start (pressing before the light, or under 100 ms after it) costs ${FALSE_START_PENALTY}, and the trial is replayed.`,
    `A wrong light costs ${WRONG_PENALTY}; no press within 1.5 s costs ${MISS_PENALTY}.`,
    `Difficulty multiplier: 2 / 3 / 4 lights ×${CHOICE_MULTIPLIER[2]} / ×${CHOICE_MULTIPLIER[3]} / ×${CHOICE_MULTIPLIER[4]} (this round: ×${difficultyMultiplier(s)}).`,
  ];
}
