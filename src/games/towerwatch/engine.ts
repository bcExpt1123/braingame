import { median, round } from '../../core/trials/stats';
import { randomInt, type Rng } from '../../core/utils/random';
import { sizeOf, type TowerWatchSettings } from './settings';

/*
 * A tower full of windows is shown, then blanked for a moment, then shown again with one window
 * changed. Tap the window that changed. The blank hides the flicker of the change, so it has to be
 * found by remembering the tower, not by seeing something move.
 */

export const STYLES = ['dark', 'lit', 'curtains', 'blinds', 'plant', 'lamp'] as const;
export type Style = (typeof STYLES)[number];

/** How long the first view stays up: a base plus a little per window. */
export const STUDY_BASE_MS = 1500;
export const STUDY_PER_WINDOW_MS = 60;

export const POINTS_FOUND = 50;
export const MAX_SPEED_BONUS = 50;
export const WRONG_PENALTY = 20;

export interface Tower {
  cols: number;
  rows: number;
  before: Style[];
  after: Style[];
  changed: number;
}

export interface RoundRecord {
  found: boolean;
  /** Window index that changed and how. */
  changed: number;
  from: Style;
  to: Style;
  wrongTaps: number;
  rtMs: number;
  speedBonus: number;
}

export interface TowerWatchState {
  limitMs: number;
  towers: Tower[];
  /** Windows tapped wrongly in the current round. */
  wrongTapped: number[];
  /** Wrong taps of the current round made on a tower that a pause swapped out (they still count). */
  carriedWrong: number;
  records: RoundRecord[];
}

export const studyMs = (windows: number) => STUDY_BASE_MS + STUDY_PER_WINDOW_MS * windows;

export function makeTower(cols: number, rows: number, rng: Rng = Math.random): Tower {
  const n = cols * rows;
  const before = Array.from({ length: n }, () => STYLES[randomInt(STYLES.length, rng)]);
  const changed = randomInt(n, rng);
  const others = STYLES.filter((s) => s !== before[changed]);
  const after = before.slice();
  after[changed] = others[randomInt(others.length, rng)];
  return { cols, rows, before, after, changed };
}

export function createGame(settings: TowerWatchSettings, rng: Rng = Math.random): TowerWatchState {
  const { cols, rows } = sizeOf(settings.windows);
  return { limitMs: settings.limitSec * 1000, towers: Array.from({ length: settings.rounds }, () => makeTower(cols, rows, rng)), wrongTapped: [], carriedWrong: 0, records: [] };
}

export const currentTower = (s: TowerWatchState): Tower | undefined => s.towers[s.records.length];
export const isDone = (s: TowerWatchState) => s.records.length >= s.towers.length;

export function speedBonus(rtMs: number, limitMs: number): number {
  return Math.round(MAX_SPEED_BONUS * Math.max(0, Math.min(1, 1 - rtMs / limitMs)));
}

function finishRound(state: TowerWatchState, found: boolean, rtMs: number): { state: TowerWatchState; record: RoundRecord } {
  const t = currentTower(state)!;
  const rt = Math.max(0, Math.round(rtMs));
  const record: RoundRecord = {
    found,
    changed: t.changed,
    from: t.before[t.changed],
    to: t.after[t.changed],
    wrongTaps: state.wrongTapped.length + state.carriedWrong,
    rtMs: rt,
    speedBonus: found ? speedBonus(rt, state.limitMs) : 0,
  };
  return { state: { ...state, wrongTapped: [], carriedWrong: 0, records: [...state.records, record] }, record };
}

export type TapResult = { outcome: 'found'; state: TowerWatchState; record: RoundRecord } | { outcome: 'wrong' | 'ignored'; state: TowerWatchState };

/** A tap on window `index` of the second view. A wrong window counts once; taps off the tower are ignored. */
export function tap(state: TowerWatchState, index: number, rtMs: number): TapResult {
  const t = currentTower(state);
  if (!t || !Number.isInteger(index) || index < 0 || index >= t.before.length) return { outcome: 'ignored', state };
  if (index === t.changed) return { outcome: 'found', ...finishRound(state, true, rtMs) };
  if (state.wrongTapped.includes(index)) return { outcome: 'ignored', state };
  return { outcome: 'wrong', state: { ...state, wrongTapped: [...state.wrongTapped, index] } };
}

/**
 * After a pause the round starts again from the first view, with a new tower: replaying the same one
 * would give a second look at it. Wrong taps already made still count.
 */
export function redeal(state: TowerWatchState, rng: Rng = Math.random): TowerWatchState {
  const t = currentTower(state);
  if (!t) return state;
  const towers = state.towers.slice();
  towers[state.records.length] = makeTower(t.cols, t.rows, rng);
  return { ...state, towers, wrongTapped: [], carriedWrong: state.carriedWrong + state.wrongTapped.length };
}

export function timeout(state: TowerWatchState): { state: TowerWatchState; record: RoundRecord } | null {
  return currentTower(state) ? finishRound(state, false, state.limitMs) : null;
}

export interface TowerWatchSummary {
  rounds: number;
  found: number;
  missed: number;
  wrongTaps: number;
  accuracy: number;
  speedBonus: number;
  medianRtMs: number;
}

export function summarize(state: TowerWatchState): TowerWatchSummary {
  const r = state.records;
  const found = r.filter((x) => x.found);
  return {
    rounds: r.length,
    found: found.length,
    missed: r.length - found.length,
    wrongTaps: r.reduce((a, x) => a + x.wrongTaps, 0) + state.wrongTapped.length + state.carriedWrong,
    accuracy: r.length ? round((found.length / r.length) * 100) : 0,
    speedBonus: found.reduce((a, x) => a + x.speedBonus, 0),
    medianRtMs: Math.round(median(found.map((x) => x.rtMs))),
  };
}

export const windowName = (t: { cols: number }, i: number) => `floor ${Math.floor(i / t.cols) + 1} from the top, window ${(i % t.cols) + 1}`;
