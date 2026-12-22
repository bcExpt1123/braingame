import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { UniquePicksSettings } from './settings';

/** Each unique pick scores this many points per item in the tray at the time. */
export const POINTS_PER_ITEM = 5;
/** Extra for picking every item in a round without a repeat. */
export const CLEAR_BONUS = 100;

export function pickPoints(traySize: number): number {
  return POINTS_PER_ITEM * traySize;
}

/** Score = Σ (5 × tray size) over unique picks + 100 per cleared round. */
export function computeScore(input: { pickPoints: number; picks: number; cleared: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Unique picks', detail: `${input.picks} picks, 5 × tray size each`, points: input.pickPoints }];
  if (input.cleared > 0) parts.push({ label: 'Cleared rounds', detail: `${input.cleared} × ${CLEAR_BONUS}`, points: input.cleared * CLEAR_BONUS });
  return buildScore(parts);
}

export function score(_settings: UniquePicksSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ pickPoints: n('pickPoints'), picks: n('picks'), cleared: n('cleared') });
}

export function scoringRules(s: UniquePicksSettings): string[] {
  return [
    `Each new pick scores ${POINTS_PER_ITEM} × the items in the tray: ${pickPoints(s.start)} with ${s.start} items, more as it grows.`,
    `+${CLEAR_BONUS} for picking every item in a round without a repeat.`,
    'Picking an item a second time ends the round; it scores nothing but keeps what you had.',
  ];
}
