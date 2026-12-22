import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { SenseSettings, SentenceLength } from './settings';

export const POINTS_PER_RIGHT = 10;
/** More than a right answer earns, so guessing loses points. */
export const WRONG_PENALTY = 15;
/** Longer sentences take longer to read. */
export const LENGTH_MULTIPLIER: Record<SentenceLength, number> = { short: 1, medium: 1.3, long: 1.7, mixed: 1.3 };

/** Per-minute factor × length multiplier, to two decimals. */
export function roundMultiplier(s: SenseSettings): number {
  return Math.round((60 / s.durationSec) * LENGTH_MULTIPLIER[s.length] * 100) / 100;
}

function multiplierLabel(s: SenseSettings): string {
  const bits: string[] = [];
  if (s.durationSec !== 60) bits.push(`per minute (${s.durationSec} s round)`);
  if (LENGTH_MULTIPLIER[s.length] !== 1) bits.push(`${s.length} sentences ×${LENGTH_MULTIPLIER[s.length]}`);
  return bits.join(' · ');
}

/** Score = (10 per right answer − 15 per wrong answer) × 60 / round length × length multiplier. */
export function computeScore(settings: SenseSettings, input: { correct: number; wrong: number }): ScoreBreakdown {
  const { correct, wrong } = input;
  const parts: ScorePart[] = [{ label: 'Right answers', detail: `${correct} × ${POINTS_PER_RIGHT}`, points: correct * POINTS_PER_RIGHT }];
  if (wrong > 0) parts.push({ label: 'Wrong answers', detail: `${wrong} × −${WRONG_PENALTY}`, points: -wrong * WRONG_PENALTY });
  const label = multiplierLabel(settings);
  return buildScore(parts, label ? { label, value: roundMultiplier(settings) } : undefined);
}

export function score(settings: SenseSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { correct: n('correct'), wrong: n('wrong') });
}

export function scoringRules(s: SenseSettings): string[] {
  return [
    `${POINTS_PER_RIGHT} points for each right answer.`,
    `−${WRONG_PENALTY} for each wrong answer, so guessing costs more than it earns.`,
    'Per minute: the total is scaled to a 60 s round.',
    `Length: short ×${LENGTH_MULTIPLIER.short}, medium and mixed ×${LENGTH_MULTIPLIER.medium}, long ×${LENGTH_MULTIPLIER.long} (this round: ×${roundMultiplier(s)} in all).`,
  ];
}
