import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import type { ErrandListSettings } from './settings';

/** Points for one step in the right place: 5 × the list length (10 at 2, 40 at 8). */
export const stepPoints = (length: number) => 5 * length;
export const SHELF_MULTIPLIER: Record<number, number> = { 6: 0.9, 9: 1, 12: 1.15 };

export function computeScore(settings: ErrandListSettings, input: { right: number }): ScoreBreakdown {
  const m = SHELF_MULTIPLIER[settings.shelf] ?? 1;
  return buildScore(
    [{ label: 'Steps in the right order', detail: `${input.right} × ${stepPoints(settings.length)}`, points: input.right * stepPoints(settings.length) }],
    m !== 1 ? { label: `${settings.shelf} items on the shelf`, value: m } : undefined,
  );
}

export function score(settings: ErrandListSettings, outcome: GameOutcome): ScoreBreakdown {
  return computeScore(settings, { right: Number(outcome.stats.right ?? 0) || 0 });
}

export function scoringRules(s: ErrandListSettings): string[] {
  return [
    `Each item picked at the right step scores 5 × the list length (${stepPoints(s.length)} with ${s.length} errands).`,
    `Shelf multiplier: 6 items ×${SHELF_MULTIPLIER[6]}, 9 ×${SHELF_MULTIPLIER[9]}, 12 ×${SHELF_MULTIPLIER[12]}.`,
    `${s.mode === 'voice' ? 'The list is spoken once.' : 'The list shows for 1.5 s + 0.9 s per errand.'} ${8} lists per game.`,
  ];
}
