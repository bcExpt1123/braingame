import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import type { BestDealSettings, Closeness, RoundKind } from './settings';

/*
 * Two or three groups of coins or price tags. Pick the group worth the most. Every group has the
 * same number of items, so the count gives nothing away, and the best group is only a set share
 * ahead of the next one.
 */

export const COINS = [1, 2, 5, 10, 20, 50, 100] as const;
/** Price tags are whole tenths between these, in cents. */
export const TAG_MIN = 50;
export const TAG_MAX = 990;

/** How much more the best group is worth than the next best: best ÷ next. */
export const RATIO: Record<Closeness, [number, number]> = { easy: [1.25, 1.8], normal: [1.1, 1.25], hard: [1.02, 1.1] };

export const POINTS_CORRECT = 50;
export const MAX_SPEED_BONUS = 50;
/** Time to answer: a base plus a little per item on screen. */
export const BASE_MS = 2000;
export const MS_PER_ITEM = 800;

export interface Round {
  kind: RoundKind;
  /** Item values per group: coin values, or prices in cents. */
  groups: number[][];
  totals: number[];
  /** Index of the group worth the most. */
  answer: number;
}

export interface RoundRecord {
  kind: RoundKind;
  totals: number[];
  answer: number;
  /** null: time ran out. */
  given: number | null;
  correct: boolean;
  rtMs: number;
  speedBonus: number;
}

export interface BestDealState {
  limitMs: number;
  rounds: Round[];
  records: RoundRecord[];
}

export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

export function itemValue(kind: RoundKind, rng: Rng): number {
  if (kind === 'coins') return COINS[randomInt(COINS.length, rng)];
  return (TAG_MIN / 10 + randomInt((TAG_MAX - TAG_MIN) / 10 + 1, rng)) * 10;
}

/** A value as shown: coins plainly, prices with two decimals. */
export function valueText(kind: RoundKind, v: number): string {
  return kind === 'coins' ? String(v) : (v / 100).toFixed(2);
}

export function limitMs(groups: number, items: number): number {
  return BASE_MS + MS_PER_ITEM * groups * items;
}

/** True when the best total is unique and ahead of the next by a ratio inside the range. */
export function fits(totals: readonly number[], closeness: Closeness): boolean {
  const sorted = [...totals].sort((a, b) => b - a);
  const [lo, hi] = RATIO[closeness];
  const ratio = sorted[0] / sorted[1];
  return sorted[0] > sorted[1] && ratio >= lo && ratio <= hi;
}

export function makeRound(kind: RoundKind, groupCount: number, items: number, closeness: Closeness, rng: Rng = Math.random): Round {
  for (let tries = 0; ; tries++) {
    const groups = Array.from({ length: groupCount }, () => Array.from({ length: items }, () => itemValue(kind, rng)).sort((a, b) => b - a));
    const totals = groups.map(sum);
    if (fits(totals, closeness)) {
      const best = Math.max(...totals);
      return { kind, groups, totals, answer: totals.indexOf(best) };
    }
    if (tries > 200_000) throw new Error('No round found');
  }
}

export function createGame(settings: BestDealSettings, rng: Rng = Math.random): BestDealState {
  // Mixed alternates, starting with coins or tags at random.
  const first = rng() < 0.5 ? 0 : 1;
  const rounds = Array.from({ length: settings.rounds }, (_, i) => {
    const kind: RoundKind = settings.kind === 'mixed' ? ((i + first) % 2 === 0 ? 'coins' : 'tags') : settings.kind;
    return makeRound(kind, settings.groups, settings.items, settings.closeness, rng);
  });
  return { limitMs: limitMs(settings.groups, settings.items), rounds, records: [] };
}

export const currentRound = (s: BestDealState): Round | undefined => s.rounds[s.records.length];
export const isDone = (s: BestDealState) => s.records.length >= s.rounds.length;

export function speedBonus(rtMs: number, limit: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / limit)));
}

/** Picks group `given` (null when time ran out). Out-of-range picks are ignored. */
export function answer(state: BestDealState, given: number | null, rtMs: number): { state: BestDealState; record: RoundRecord } | null {
  const r = currentRound(state);
  if (!r) return null;
  if (given != null && (!Number.isInteger(given) || given < 0 || given >= r.groups.length)) return null;
  const rt = Math.max(0, Math.round(rtMs));
  const correct = given === r.answer;
  const record: RoundRecord = { kind: r.kind, totals: r.totals, answer: r.answer, given, correct, rtMs: rt, speedBonus: correct ? speedBonus(rt, state.limitMs) : 0 };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface BestDealSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
}

export function summarize(state: BestDealState): BestDealSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  return {
    answered: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    speedBonus: right.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
  };
}

export const GROUP_NAMES = ['A', 'B', 'C'] as const;
