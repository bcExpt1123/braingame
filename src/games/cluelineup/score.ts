import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { ClueLineupSettings } from './settings';

export const WRONG_CHECK_PENALTY = 15;
/** The wider clue set mixes in harder kinds (between, not next to). */
export const ALL_CLUES_MULTIPLIER = 1.2;

/** Points for a solved puzzle: 20 per item. */
export const pointsPerPuzzle = (items: number) => 20 * items;

export function computeScore(settings: ClueLineupSettings, input: { solved: number; wrongChecks: number }): ScoreBreakdown {
  const per = pointsPerPuzzle(settings.items);
  const parts: ScorePart[] = [{ label: 'Solved puzzles', detail: `${input.solved} × ${per}`, points: input.solved * per }];
  if (input.wrongChecks > 0) parts.push({ label: 'Wrong checks', detail: `${input.wrongChecks} × −${WRONG_CHECK_PENALTY}`, points: -input.wrongChecks * WRONG_CHECK_PENALTY });
  return buildScore(parts, settings.clues === 'all' ? { label: 'All clue types', value: ALL_CLUES_MULTIPLIER } : undefined);
}

export function score(settings: ClueLineupSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { solved: n('solved'), wrongChecks: n('wrongChecks') });
}

export function scoringRules(s: ClueLineupSettings): string[] {
  return [
    `Each solved puzzle scores 20 per item: ${pointsPerPuzzle(s.items)} with ${s.items} items.`,
    `−${WRONG_CHECK_PENALTY} for each check that isn't the answer. A wrong check marks the clues your lineup breaks.`,
    'Showing the answer scores nothing for that puzzle.',
    `All clue types ×${ALL_CLUES_MULTIPLIER}; basic ×1. Every puzzle has exactly one answer.`,
  ];
}
