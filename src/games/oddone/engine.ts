import { median } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { OddOneSettings } from './settings';

export type Kind = 'color' | 'angle' | 'size';
export const ALL_KINDS: Kind[] = ['color', 'angle', 'size'];

/**
 * How far the odd tile is from the rest, from the first round to the last.
 * color: lightness points (HSL %), angle: degrees, size: percent of the normal size.
 * The difference shrinks geometrically, so each round is a similar step harder than the one before.
 */
export const DIFF_RANGE: Record<Kind, readonly [number, number]> = {
  color: [16, 3],
  angle: [40, 6],
  size: [32, 6],
};

export interface Round {
  kind: Kind;
  /** 0 for the first round, rounds − 1 for the last. */
  step: number;
  cells: number;
  oddIndex: number;
  /** The difference for this round, in the kind's unit, one decimal. */
  diff: number;
  /** +1: lighter / turned clockwise / bigger; −1: the other way. */
  sign: 1 | -1;
  /** Look shared by all tiles this round. */
  hue: number;
  baseAngle: number;
}

export interface RoundResult {
  step: number;
  kind: Kind;
  diff: number;
  /** Time from the round appearing to the right tap, ms. */
  rtMs: number;
  wrongTaps: number;
}

export interface OddOneState {
  rounds: Round[];
  results: RoundResult[];
  /** Wrong taps in the current round so far. */
  wrongTaps: number;
}

export function diffFor(kind: Kind, step: number, total: number): number {
  const [start, end] = DIFF_RANGE[kind];
  const t = total > 1 ? step / (total - 1) : 0;
  return Math.round(start * (end / start) ** t * 10) / 10;
}

export function buildRounds(settings: OddOneSettings, rng: Rng = Math.random): Round[] {
  const cells = settings.grid * settings.grid;
  return Array.from({ length: settings.rounds }, (_, step) => {
    const kind = settings.kind === 'mixed' ? ALL_KINDS[randomInt(ALL_KINDS.length, rng)] : settings.kind;
    return {
      kind,
      step,
      cells,
      oddIndex: randomInt(cells, rng),
      diff: diffFor(kind, step, settings.rounds),
      sign: rng() < 0.5 ? 1 : -1,
      hue: randomInt(360, rng),
      baseAngle: randomInt(360, rng),
    };
  });
}

export function createGame(settings: OddOneSettings, rng: Rng = Math.random): OddOneState {
  return { rounds: buildRounds(settings, rng), results: [], wrongTaps: 0 };
}

export function currentRound(state: OddOneState): Round | undefined {
  return state.rounds[state.results.length];
}

export function isDone(state: OddOneState): boolean {
  return state.results.length >= state.rounds.length;
}

export type PickOutcome = 'found' | 'wrong' | 'done' | 'ignored';

/** A tap on a tile. A wrong tap counts against the round, which goes on until the odd tile is found. */
export function pick(state: OddOneState, index: number, rtMs: number): { state: OddOneState; outcome: PickOutcome; result?: RoundResult } {
  const round = currentRound(state);
  if (!round || !Number.isInteger(index) || index < 0 || index >= round.cells) return { state, outcome: 'ignored' };
  if (index !== round.oddIndex) return { state: { ...state, wrongTaps: state.wrongTaps + 1 }, outcome: 'wrong' };
  const result: RoundResult = { step: round.step, kind: round.kind, diff: round.diff, rtMs: Math.max(0, Math.round(rtMs)), wrongTaps: state.wrongTaps };
  const next: OddOneState = { ...state, results: [...state.results, result], wrongTaps: 0 };
  return { state: next, outcome: isDone(next) ? 'done' : 'found', result };
}

/** How one tile looks: fill lightness, rotation and scale. */
export function tileLook(round: Round, index: number): { light: number; angle: number; scale: number } {
  const odd = index === round.oddIndex;
  const d = odd ? round.diff * round.sign : 0;
  return {
    light: 52 + (round.kind === 'color' ? d : 0),
    angle: round.baseAngle + (round.kind === 'angle' ? d : 0),
    scale: 1 + (round.kind === 'size' ? d / 100 : 0),
  };
}

export interface OddOneSummary {
  found: number;
  wrongTaps: number;
  /** Rounds found with no wrong tap. */
  firstTry: number;
  medianRtMs: number;
  /** Smallest difference found on the first try, per kind; null when none. */
  finest: Partial<Record<Kind, number>>;
  /** Σ step over found rounds: what the difficulty points are built from. */
  stepSum: number;
}

export function summarize(results: readonly RoundResult[]): OddOneSummary {
  const finest: Partial<Record<Kind, number>> = {};
  for (const r of results) {
    if (r.wrongTaps === 0 && (finest[r.kind] == null || r.diff < finest[r.kind]!)) finest[r.kind] = r.diff;
  }
  return {
    found: results.length,
    wrongTaps: results.reduce((s, r) => s + r.wrongTaps, 0),
    firstTry: results.filter((r) => r.wrongTaps === 0).length,
    medianRtMs: Math.round(median(results.map((r) => r.rtMs))),
    finest,
    stepSum: results.reduce((s, r) => s + r.step, 0),
  };
}

export function diffText(kind: Kind, diff: number): string {
  return kind === 'angle' ? `${diff}°` : `${diff}${kind === 'color' ? ' pts lightness' : '% size'}`;
}
