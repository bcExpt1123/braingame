import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { BLOOM_POINTS, CLOSENESS_BONUS, STREAK_BONUS, STREAK_CAP } from './engine';
import type { Band, GreenhouseSettings, Speed } from './settings';

export const LOSS_PENALTY = 30;
export const POT_MULTIPLIER: Record<number, number> = { 2: 0.8, 3: 1, 4: 1.2, 5: 1.4 };
export const SPEED_MULTIPLIER: Record<Speed, number> = { slow: 0.85, normal: 1, fast: 1.2 };
export const BAND_MULTIPLIER: Record<Band, number> = { wide: 0.85, normal: 1, narrow: 1.25 };

export function roundMultiplier(s: GreenhouseSettings): number {
  return Math.round((POT_MULTIPLIER[s.pots] ?? 1) * SPEED_MULTIPLIER[s.speed] * BAND_MULTIPLIER[s.band] * 100) / 100;
}

function label(s: GreenhouseSettings): string {
  return [s.pots !== 3 && `${s.pots} pots ×${POT_MULTIPLIER[s.pots]}`, s.speed !== 'normal' && `${s.speed} ×${SPEED_MULTIPLIER[s.speed]}`, s.band !== 'normal' && `${s.band} band ×${BAND_MULTIPLIER[s.band]}`].filter(Boolean).join(' · ');
}

export function computeScore(settings: GreenhouseSettings, input: { blooms: number; bloomPoints: number; drowned: number; wilted: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Blooms', detail: `${input.blooms}, with closeness and streak bonuses`, points: input.bloomPoints }];
  const lost = input.drowned + input.wilted;
  if (lost > 0) parts.push({ label: 'Plants lost', detail: `${input.drowned} drowned, ${input.wilted} wilted × −${LOSS_PENALTY}`, points: -lost * LOSS_PENALTY });
  const m = roundMultiplier(settings);
  return buildScore(parts, m !== 1 ? { label: label(settings), value: m } : undefined);
}

export function score(settings: GreenhouseSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { blooms: n('blooms'), bloomPoints: n('bloomPoints'), drowned: n('drowned'), wilted: n('wilted') });
}

export function scoringRules(s: GreenhouseSettings): string[] {
  return [
    `${BLOOM_POINTS} per bloom, plus up to ${CLOSENESS_BONUS} for stopping near the middle of the band.`,
    `Streak: each bloom in a row after the first adds ${STREAK_BONUS} more (+${STREAK_BONUS}, +${STREAK_BONUS * 2}, … up to +${STREAK_BONUS * STREAK_CAP}). A lost plant ends the streak.`,
    `−${LOSS_PENALTY} for each plant that drowns (watered past its band) or wilts (left waiting too long).`,
    `Pots: 2 ×0.8 … 5 ×1.4. Speed: slow ×0.85, fast ×1.2. Band: wide ×0.85, narrow ×1.25. Yours: ×${roundMultiplier(s)}.`,
  ];
}
