import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { FALSE_TAP_PENALTY, HIT_POINTS } from './engine';
import type { ToneHuntSettings } from './settings';

/** Score = 20 × hits − 15 × false taps. */
export function computeScore(_settings: ToneHuntSettings, input: { hits: number; falseTaps: number }): ScoreBreakdown {
  const parts: ScorePart[] = [{ label: 'Hits', detail: `${input.hits} × ${HIT_POINTS}`, points: input.hits * HIT_POINTS }];
  if (input.falseTaps > 0) parts.push({ label: 'False taps', detail: `${input.falseTaps} × −${FALSE_TAP_PENALTY}`, points: -input.falseTaps * FALSE_TAP_PENALTY });
  return buildScore(parts);
}

export function score(settings: ToneHuntSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { hits: n('hits'), falseTaps: n('falseTaps') });
}

export function scoringRules(_s: ToneHuntSettings): string[] {
  return [
    `${HIT_POINTS} points for each tap while the target tone plays.`,
    `−${FALSE_TAP_PENALTY} for each tap on a tone that is not the target. A missed target scores nothing.`,
    'A perfect trial makes the tones 25% closer in pitch; two or more mistakes move them 30% apart. The summary shows the final gap in cents (100 cents = 1 semitone).',
  ];
}
