import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { FAR, NEAR, POINTS_PER_OBJECT } from './engine';
import type { WhereWasItSettings } from './settings';

export function computeScore(input: { points: number; right: number; placed: number }): ScoreBreakdown {
  return buildScore([{ label: 'Objects put back', detail: `${input.right}/${input.placed} in the right place, scaled by count`, points: Math.max(0, Math.round(input.points)) }]);
}

export function score(_settings: WhereWasItSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ points: n('points'), right: n('right'), placed: n('placed') });
}

export function scoringRules(s: WhereWasItSettings): string[] {
  return [
    s.layout === 'grid'
      ? `Each object put back in its own square scores ${POINTS_PER_OBJECT}.`
      : `Each object scores up to ${POINTS_PER_OBJECT} by how close you put it: full points within ${NEAR} units of its spot (the field is 100 wide), nothing from ${FAR} away. It counts as in the right place with 7 points or more.`,
    'Each round’s points are scaled by how many objects it had: ×0.85 for 3 objects up to ×1.3 for 12.',
    s.adaptive ? 'Adaptive count: every object right → one more next round; two or more wrong → one fewer (3–12).' : 'Every round has the same number of objects.',
  ];
}
