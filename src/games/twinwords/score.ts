import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import { LENGTH_MULTIPLIER, POINTS_PER_RIGHT, WRONG_PENALTY } from './rules';
import type { TwinWordsSettings } from './settings';

/** Per-minute factor × length multiplier, to two decimals. */
export function roundMultiplier(s: TwinWordsSettings): number {
  return Math.round((60 / s.durationSec) * LENGTH_MULTIPLIER[s.length] * 100) / 100;
}

function multiplierLabel(s: TwinWordsSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (LENGTH_MULTIPLIER[s.length] !== 1) bits.push(`${s.length} characters ×${LENGTH_MULTIPLIER[s.length]}`);
  return bits.join(' · ');
}

/** Score = (10 per right row − 15 per wrong row) × 60 / round length × length multiplier. */
export function computeScore(settings: TwinWordsSettings, input: { correct: number; wrong: number }): ScoreBreakdown {
  const { correct, wrong } = input;
  const parts: ScorePart[] = [{ label: 'Right rows', detail: `${correct} × ${POINTS_PER_RIGHT}`, points: correct * POINTS_PER_RIGHT }];
  if (wrong > 0) parts.push({ label: 'Wrong rows', detail: `${wrong} × −${WRONG_PENALTY}`, points: -wrong * WRONG_PENALTY });
  const label = multiplierLabel(settings);
  return buildScore(parts, label ? { label, value: roundMultiplier(settings) } : undefined);
}

export function score(settings: TwinWordsSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong') });
}

export function scoringRules(s: TwinWordsSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} points for each row marked right.`,
    `−${WRONG_PENALTY} for each row marked wrong, so guessing costs more than it earns.`,
    'Per minute: the total is scaled to a 60 s round.',
    `Length: 4 characters ×${LENGTH_MULTIPLIER[4]}, 6 ×${LENGTH_MULTIPLIER[6]}, 8 ×${LENGTH_MULTIPLIER[8]} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
