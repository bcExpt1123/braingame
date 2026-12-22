import { round as roundTo } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { ITEMS } from './items';
import type { UniquePicksSettings } from './settings';

export interface RoundState {
  /** Items in the tray, by id. */
  tray: number[];
  /** Grid cell of each tray item (same order as `tray`). */
  cells: number[];
  /** Ids picked so far, in order. */
  picked: number[];
  /** Ids not dealt yet, in the order they will join. */
  pool: number[];
  /** Set when the round is over: a repeat pick, or every item picked. */
  end: null | { kind: 'repeat'; id: number } | { kind: 'cleared' };
}

/** The most items a tray reaches: it stops growing once every item has been picked. */
export function maxTray(s: Pick<UniquePicksSettings, 'start' | 'growEvery'>): number {
  if (s.growEvery === 0) return s.start;
  // Unpicked after k picks = start + floor(k / N) − k; the round is cleared when that reaches 0.
  let k = 0;
  while (s.start + Math.floor(k / s.growEvery) - k > 0) k++;
  return s.start + Math.floor(k / s.growEvery);
}

/** Grid size for the tray: always some empty cells, so a reshuffle is easy to see. */
export function gridFor(s: Pick<UniquePicksSettings, 'start' | 'growEvery'>): { cols: number; rows: number } {
  const n = maxTray(s);
  if (n <= 5) return { cols: 3, rows: 3 };
  if (n <= 11) return { cols: 4, rows: 4 };
  return { cols: 5, rows: 4 };
}

/** New positions for every item; at least one item always moves. */
function place(count: number, cells: number, prev: readonly number[], rng: Rng): number[] {
  const all = Array.from({ length: cells }, (_, i) => i);
  for (let tries = 0; tries < 20; tries++) {
    const next = shuffle(all, rng).slice(0, count);
    if (count === 0 || next.some((c, i) => c !== prev[i])) return next;
  }
  return shuffle(all, rng).slice(0, count);
}

export function createRound(settings: UniquePicksSettings, rng: Rng = Math.random): RoundState {
  const order = shuffle(ITEMS.map((it) => it.id), rng);
  const tray = order.slice(0, settings.start);
  const { cols, rows } = gridFor(settings);
  return { tray, cells: place(tray.length, cols * rows, [], rng), picked: [], pool: order.slice(settings.start), end: null };
}

export interface PickResult {
  state: RoundState;
  unique: boolean;
  /** Items in the tray when the pick was made. */
  traySize: number;
  /** Id of the item that joined after this pick, if any. */
  added: number | null;
}

/** Picks an item. A repeat ends the round; otherwise the tray may grow and is reshuffled. */
export function pickItem(state: RoundState, settings: UniquePicksSettings, id: number, rng: Rng = Math.random): PickResult {
  const traySize = state.tray.length;
  if (state.end || !state.tray.includes(id)) return { state, unique: false, traySize, added: null };
  if (state.picked.includes(id)) return { state: { ...state, end: { kind: 'repeat', id } }, unique: false, traySize, added: null };
  const picked = [...state.picked, id];
  let { tray, pool } = state;
  let added: number | null = null;
  if (settings.growEvery > 0 && picked.length % settings.growEvery === 0 && pool.length > 0) {
    added = pool[0];
    tray = [...tray, added];
    pool = pool.slice(1);
  }
  const cleared = tray.every((t) => picked.includes(t));
  const { cols, rows } = gridFor(settings);
  const cells = cleared ? state.cells : place(tray.length, cols * rows, state.cells, rng);
  return { state: { tray, cells, picked, pool, end: cleared ? { kind: 'cleared' } : null }, unique: true, traySize, added };
}

export interface RoundResult {
  round: number;
  /** Unique picks before the round ended. */
  picks: number;
  cleared: boolean;
  /** Tray size at the end. */
  tray: number;
  points: number;
}

export interface UniqueSummary {
  rounds: number;
  picks: number;
  cleared: number;
  bestRound: number;
  /** Mean unique picks per round, one decimal. */
  meanPicks: number;
}

export function summarize(results: readonly RoundResult[]): UniqueSummary {
  const picks = results.reduce((s, r) => s + r.picks, 0);
  return {
    rounds: results.length,
    picks,
    cleared: results.filter((r) => r.cleared).length,
    bestRound: results.reduce((m, r) => Math.max(m, r.picks), 0),
    meanPicks: results.length ? roundTo(picks / results.length, 1) : 0,
  };
}
