import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown } from '../../core/scoring/types';
import { FIND_POINTS, MAX_BONUS, WRONG_PENALTY } from './engine';
import type { TextHunterSettings } from './settings';

export function computeScore(input: { finds: number; bonus: number; wrongTaps: number }): ScoreBreakdown {
  const finds = Math.max(0, input.finds);
  const wrong = Math.max(0, input.wrongTaps);
  return buildScore([
    { label: 'Finds', detail: `${finds} × ${FIND_POINTS}`, points: finds * FIND_POINTS },
    { label: 'Speed bonus', detail: 'against par', points: Math.max(0, Math.round(input.bonus)) },
    { label: 'Wrong taps', detail: `${wrong} × −${WRONG_PENALTY}`, points: -wrong * WRONG_PENALTY },
  ]);
}

export function score(_settings: TextHunterSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore({ finds: n('finds'), bonus: n('bonus'), wrongTaps: n('wrongTaps') });
}

export function scoringRules(s: TextHunterSettings): string[] {
  return [
    `${FIND_POINTS} points for every find, plus a speed bonus of up to ${MAX_BONUS}: ${MAX_BONUS / 2} at par, nothing at twice par or slower.`,
    'Par is 1 s + 20 ms per word of the passage, × 1.5 for a fact question (about 2.2 s for a short passage word, 8 s for a long passage fact).',
    `−${WRONG_PENALTY} for every wrong word tapped.${s.timeLimitSec ? ` A round with no find in ${s.timeLimitSec} s scores nothing.` : ''}`,
  ];
}
