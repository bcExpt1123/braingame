import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { ELSEWHERE_POINTS, RIGHT_POINTS } from './engine';
import type { MemoryWalkSettings, RecallOrder } from './settings';

/** Walking the route backwards or jumping around is harder than retracing it. */
export const ORDER_MULTIPLIER: Record<RecallOrder, number> = { forward: 1, backward: 1.2, random: 1.3 };
export const TYPE_MULTIPLIER = 1.2;
export const TIME_MULTIPLIER: Record<number, number> = { 2000: 1.25, 4000: 1, 6000: 0.85 };

export function roundMultiplier(s: MemoryWalkSettings): number {
  return Math.round(ORDER_MULTIPLIER[s.order] * (s.answer === 'type' ? TYPE_MULTIPLIER : 1) * (TIME_MULTIPLIER[s.stopMs] ?? 1) * 100) / 100;
}

function label(s: MemoryWalkSettings): string {
  return [s.order !== 'forward' && `${s.order} ×${ORDER_MULTIPLIER[s.order]}`, s.answer === 'type' && `typed ×${TYPE_MULTIPLIER}`, s.stopMs !== 4000 && `${s.stopMs / 1000} s per stop ×${TIME_MULTIPLIER[s.stopMs]}`].filter(Boolean).join(' · ');
}

export function computeScore(settings: MemoryWalkSettings, input: { right: number; elsewhere: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Right item at its stop', detail: `${input.right} × ${RIGHT_POINTS}`, points: input.right * RIGHT_POINTS }];
  if (input.elsewhere > 0) parts.push({ label: 'Right item, wrong stop', detail: `${input.elsewhere} × ${ELSEWHERE_POINTS}`, points: input.elsewhere * ELSEWHERE_POINTS });
  const m = roundMultiplier(settings);
  return buildScore(parts, m !== 1 ? { label: label(settings), value: m } : undefined);
}

export function score(settings: MemoryWalkSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { right: n('right'), elsewhere: n('elsewhere') });
}

export function scoringRules(s: MemoryWalkSettings): string[] {
  return [
    `${RIGHT_POINTS} points for each stop where you name the right item.`,
    `${ELSEWHERE_POINTS} points when you name an item from the walk, but from another stop.`,
    `Recall order: forward ×1, backward ×${ORDER_MULTIPLIER.backward}, random ×${ORDER_MULTIPLIER.random}. Typing ×${TYPE_MULTIPLIER}. Time per stop: 2 s ×1.25, 4 s ×1, 6 s ×0.85. Yours: ×${roundMultiplier(s)}.`,
  ];
}
