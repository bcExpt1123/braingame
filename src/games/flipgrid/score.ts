import type { GameOutcome } from '../../core/games/types';
import { buildScore, type ScoreBreakdown, type ScorePart } from '../../core/scoring/types';
import type { Difficulty, FlipGridSettings, FlipPattern } from './settings';

/** Per tile of the board, for solving it at all. */
export const SOLVE_POINTS_PER_TILE = 20;
/** Per tile of the board, at full efficiency (moves = fewest possible). */
export const EFFICIENCY_POINTS_PER_TILE = 30;
/** Per tile of the board, per hint. */
export const HINT_COST_PER_TILE = 5;

export const PATTERN_MULTIPLIER: Record<FlipPattern, number> = { plus: 1, square: 1.2 };
export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = { easy: 1, medium: 1.15, hard: 1.3 };

export interface FlipGridScoreInput {
  moves: number;
  par: number;
  hints: number;
}

export function difficultyMultiplier(s: FlipGridSettings): number {
  return Math.round(PATTERN_MULTIPLIER[s.pattern] * DIFFICULTY_MULTIPLIER[s.difficulty] * 100) / 100;
}

/**
 * Score = (20 × tiles + 30 × tiles × fewest / moves − 5 × tiles × hints) × multiplier.
 * Only solved boards are scored (the shell scores a game when it finishes, and this one finishes when solved).
 */
export function computeScore(settings: FlipGridSettings, input: FlipGridScoreInput): ScoreBreakdown {
  const tiles = settings.size * settings.size;
  const moves = Math.max(input.moves, input.par, 1);
  const parts: ScorePart[] = [
    { label: 'Solved', detail: `${settings.size}×${settings.size}, ${tiles} tiles × ${SOLVE_POINTS_PER_TILE}`, points: tiles * SOLVE_POINTS_PER_TILE },
    {
      label: 'Efficiency',
      detail: `${input.moves} moves vs ${input.par} fewest`,
      points: Math.round((tiles * EFFICIENCY_POINTS_PER_TILE * input.par) / moves),
    },
  ];
  if (input.hints > 0) {
    parts.push({ label: 'Hints', detail: `${input.hints} × −${tiles * HINT_COST_PER_TILE}`, points: -input.hints * tiles * HINT_COST_PER_TILE });
  }
  const mult = difficultyMultiplier(settings);
  return buildScore(parts, mult !== 1 ? { label: 'Difficulty', value: mult } : undefined);
}

export function score(settings: FlipGridSettings, outcome: GameOutcome): ScoreBreakdown {
  const n = (k: string) => Number(outcome.stats[k] ?? 0) || 0;
  return computeScore(settings, { moves: n('moves'), par: n('par'), hints: n('hints') });
}

export function scoringRules(s: FlipGridSettings): string[] {
  const tiles = s.size * s.size;
  return [
    `Solving the board earns ${SOLVE_POINTS_PER_TILE} points per tile (${tiles * SOLVE_POINTS_PER_TILE} on ${s.size}×${s.size}).`,
    `Efficiency: up to ${tiles * EFFICIENCY_POINTS_PER_TILE} more, scaled by the fewest possible moves ÷ your moves. Solve it in the fewest moves for the full amount; twice as many moves earns half.`,
    `Each hint costs ${tiles * HINT_COST_PER_TILE} points. Reset puts the board back as dealt, but moves already made still count.`,
    `Difficulty multiplier: square pattern ×${PATTERN_MULTIPLIER.square}; medium ×${DIFFICULTY_MULTIPLIER.medium}, hard ×${DIFFICULTY_MULTIPLIER.hard} (this board: ×${difficultyMultiplier(s)}).`,
  ];
}
