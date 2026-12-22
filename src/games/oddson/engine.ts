import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { Closeness, OddsOnSettings, RoundDisplay } from './settings';

/*
 * Two bags of marbles, two spinners or two piles of cards, and a color to hope for. Pick the one
 * that gives the better chance of that color. Half the rounds are traps: the better choice holds
 * fewer (or as many) of the color, only out of a smaller total, so counting the color alone fails.
 */

export const COLORS = [
  { id: 'blue', name: 'blue', css: '#3b82f6' },
  { id: 'red', name: 'red', css: '#ef4444' },
  { id: 'green', name: 'green', css: '#22c55e' },
  { id: 'yellow', name: 'yellow', css: '#facc15' },
] as const;
export type ColorId = (typeof COLORS)[number]['id'];

export const MIN_TOTAL = 4;
export const MAX_TOTAL = 16;
/** Difference of the two chances, in percentage points, by closeness. */
export const GAP: Record<Closeness, [number, number]> = { easy: [20, 60], normal: [8, 20], hard: [2, 8] };
/** Share of rounds where the better choice has no more of the color than the other. */
export const TRAP_SHARE = 0.5;

export const POINTS_CORRECT = 50;
export const MAX_SPEED_BONUS = 50;
/** Time to pick. */
export const LIMIT_MS = 10_000;

export interface Option {
  /** The items in display order. */
  items: ColorId[];
  hits: number;
  total: number;
}

export interface Round {
  display: RoundDisplay;
  target: ColorId;
  options: [Option, Option];
  /** 0 or 1: the option with the better chance. */
  answer: number;
  trap: boolean;
}

export interface RoundRecord {
  display: RoundDisplay;
  target: ColorId;
  /** "3/5" for each option. */
  odds: [string, string];
  answer: number;
  given: number | null;
  correct: boolean;
  trap: boolean;
  rtMs: number;
  speedBonus: number;
}

export interface OddsOnState {
  rounds: Round[];
  records: RoundRecord[];
}

export const chance = (o: { hits: number; total: number }) => o.hits / o.total;
export const pct = (o: { hits: number; total: number }) => Math.round(chance(o) * 100);
export const oddsText = (o: { hits: number; total: number }) => `${o.hits}/${o.total}`;

/** Fills an option: `hits` of the target, the rest in one or two other colors, shuffled. */
function fill(target: ColorId, hits: number, total: number, rng: Rng): Option {
  const others = shuffle(
    COLORS.map((c) => c.id).filter((c) => c !== target),
    rng,
  ).slice(0, 1 + randomInt(2, rng));
  const items: ColorId[] = Array.from({ length: hits }, () => target);
  for (let i = hits; i < total; i++) items.push(others[randomInt(others.length, rng)]);
  return { items: shuffle(items, rng), hits, total };
}

/** True when the two chances differ by a gap in range (percentage points, exact fractions). */
export function gapFits(a: { hits: number; total: number }, b: { hits: number; total: number }, closeness: Closeness): boolean {
  const gap = Math.abs(chance(a) - chance(b)) * 100;
  const [lo, hi] = GAP[closeness];
  return gap >= lo - 1e-9 && gap <= hi + 1e-9;
}

export function makeRound(display: RoundDisplay, closeness: Closeness, trap: boolean, rng: Rng = Math.random): Round {
  const target = COLORS[randomInt(COLORS.length, rng)].id;
  for (let tries = 0; ; tries++) {
    const tA = MIN_TOTAL + randomInt(MAX_TOTAL - MIN_TOTAL + 1, rng);
    const tB = MIN_TOTAL + randomInt(MAX_TOTAL - MIN_TOTAL + 1, rng);
    const a = { hits: 1 + randomInt(tA - 1, rng), total: tA };
    const b = { hits: 1 + randomInt(tB - 1, rng), total: tB };
    if (chance(a) === chance(b) || !gapFits(a, b, closeness)) continue;
    const [better, worse] = chance(a) > chance(b) ? [a, b] : [b, a];
    const isTrap = better.hits <= worse.hits;
    if (isTrap !== trap && tries < 20_000) continue;
    const answer = randomInt(2, rng);
    const opts = answer === 0 ? [better, worse] : [worse, better];
    return { display, target, options: [fill(target, opts[0].hits, opts[0].total, rng), fill(target, opts[1].hits, opts[1].total, rng)], answer, trap: isTrap };
  }
}

const ORDER: RoundDisplay[] = ['bags', 'spinners', 'cards'];

export function createGame(settings: OddsOnSettings, rng: Rng = Math.random): OddsOnState {
  const traps = shuffle(
    Array.from({ length: settings.rounds }, (_, i) => i < Math.round(settings.rounds * TRAP_SHARE)),
    rng,
  );
  const start = randomInt(3, rng);
  const rounds = traps.map((trap, i) => makeRound(settings.display === 'mixed' ? ORDER[(start + i) % 3] : settings.display, settings.closeness, trap, rng));
  return { rounds, records: [] };
}

export const currentRound = (s: OddsOnState): Round | undefined => s.rounds[s.records.length];
export const isDone = (s: OddsOnState) => s.records.length >= s.rounds.length;

export function speedBonus(rtMs: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / LIMIT_MS)));
}

export function answer(state: OddsOnState, given: number | null, rtMs: number): { state: OddsOnState; record: RoundRecord } | null {
  const r = currentRound(state);
  if (!r || (given != null && given !== 0 && given !== 1)) return null;
  const rt = Math.max(0, Math.round(rtMs));
  const correct = given === r.answer;
  const record: RoundRecord = {
    display: r.display,
    target: r.target,
    odds: [oddsText(r.options[0]), oddsText(r.options[1])],
    answer: r.answer,
    given,
    correct,
    trap: r.trap,
    rtMs: rt,
    speedBonus: correct ? speedBonus(rt) : 0,
  };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface OddsOnSummary {
  answered: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
  trapRight: number;
  trapTotal: number;
}

export function summarize(state: OddsOnState): OddsOnSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  const traps = r.filter((x) => x.trap);
  return {
    answered: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    speedBonus: right.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
    trapRight: traps.filter((x) => x.correct).length,
    trapTotal: traps.length,
  };
}

export const colorOf = (id: ColorId) => COLORS.find((c) => c.id === id) ?? COLORS[0];
export const OPTION_NAMES = ['A', 'B'] as const;
