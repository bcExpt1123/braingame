import { mean, median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import { frequencyOf, variabilityOf, type HoldTargetSettings } from './settings';

export const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'hexagon', 'star'] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = [
  { id: 'red', hex: '#ef4444' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'green', hex: '#22c55e' },
  { id: 'orange', hex: '#f59e0b' },
] as const;
export type Color = (typeof COLORS)[number]['id'];

export interface Item {
  shape: Shape;
  color: Color;
}

/** How long the image stays up at the start of each trial, ms. A press counts any time before the next image. */
export const SHOW_MS = 400;
/** The first few images are never the target, so a habit can form first. */
export const SAFE_START = 3;

export interface Trial {
  item: Item;
  target: boolean;
  /** Image + blank, ms. */
  durationMs: number;
}

export type TrialResult = 'hit' | 'miss' | 'held' | 'slip';

export interface Response {
  result: TrialResult;
  /** Time from the image appearing to the press; null without a press. */
  rtMs: number | null;
}

export interface HoldTargetState {
  target: Item;
  trials: Trial[];
  responses: Response[];
  /** Press time in the current trial, before it ends. */
  pending: number | null;
}

export const sameItem = (a: Item, b: Item) => a.shape === b.shape && a.color === b.color;
export const itemName = (i: Item) => `${i.color} ${i.shape}`;
export const colorHex = (c: Color) => COLORS.find((x) => x.id === c)?.hex ?? '#888';

export const ALL_ITEMS: Item[] = SHAPES.flatMap((shape) => COLORS.map((c) => ({ shape, color: c.id })));

/** Number of target trials: the share of the trial count, at least 2. */
export function targetCount(s: HoldTargetSettings): number {
  return Math.max(2, Math.round((s.trials * frequencyOf(s.frequency).pct) / 100));
}

/** Target positions: none in the first SAFE_START trials and never two in a row. */
function targetFlags(trials: number, targets: number, rng: Rng): boolean[] {
  for (;;) {
    const rest = shuffle(
      Array.from({ length: trials - SAFE_START }, (_, i) => i < targets),
      rng,
    );
    const flags = [...Array<boolean>(SAFE_START).fill(false), ...rest];
    if (!flags.some((f, i) => f && flags[i - 1])) return flags;
  }
}

/**
 * Non-target images come from the other 23 shape/color pairs, so about a third share the target's
 * shape or color (lures). The same image never shows twice in a row.
 */
export function createGame(s: HoldTargetSettings, rng: Rng = Math.random): HoldTargetState {
  const target = ALL_ITEMS[randomInt(ALL_ITEMS.length, rng)];
  const others = ALL_ITEMS.filter((i) => !sameItem(i, target));
  const { minMs, maxMs } = variabilityOf(s.variability);
  let prev: Item | null = null;
  const trials = targetFlags(s.trials, targetCount(s), rng).map((isTarget) => {
    let item = target;
    if (!isTarget) {
      do item = others[randomInt(others.length, rng)];
      while (prev && sameItem(item, prev));
    }
    prev = item;
    return { item, target: isTarget, durationMs: minMs + randomInt(maxMs - minMs + 1, rng) };
  });
  return { target, trials, responses: [], pending: null };
}

export const currentTrial = (s: HoldTargetState): Trial | undefined => s.trials[s.responses.length];
export const isDone = (s: HoldTargetState) => s.responses.length >= s.trials.length;

/** A press during the current trial. Only the first press of a trial counts. */
export function press(s: HoldTargetState, rtMs: number): { state: HoldTargetState; result: 'hit' | 'slip' | null } {
  const trial = currentTrial(s);
  if (!trial || s.pending != null) return { state: s, result: null };
  return { state: { ...s, pending: Math.max(0, Math.round(rtMs)) }, result: trial.target ? 'slip' : 'hit' };
}

/** The trial's time is up: resolve it with or without a press. */
export function endTrial(s: HoldTargetState): { state: HoldTargetState; response: Response | null; done: boolean } {
  const trial = currentTrial(s);
  if (!trial) return { state: s, response: null, done: true };
  const pressed = s.pending != null;
  const result: TrialResult = trial.target ? (pressed ? 'slip' : 'held') : pressed ? 'hit' : 'miss';
  const response = { result, rtMs: s.pending };
  const next = { ...s, responses: [...s.responses, response], pending: null };
  return { state: next, response, done: isDone(next) };
}

export interface HoldTargetSummary {
  hits: number;
  misses: number;
  held: number;
  slips: number;
  /** Percent of targets held back on. */
  holdRate: number;
  /** Percent of other images pressed for. */
  hitRate: number;
  medianRtMs: number;
  /** Standard deviation of press times on hits, ms: lower means steadier. */
  rtSdMs: number;
}

export function summarize(s: Pick<HoldTargetState, 'responses'>): HoldTargetSummary {
  const count = (r: TrialResult) => s.responses.filter((x) => x.result === r).length;
  const hits = count('hit');
  const misses = count('miss');
  const held = count('held');
  const slips = count('slip');
  const rts = s.responses.filter((r) => r.result === 'hit').map((r) => r.rtMs ?? 0);
  const m = mean(rts);
  const sd = rts.length > 1 ? Math.sqrt(rts.reduce((a, v) => a + (v - m) ** 2, 0) / rts.length) : 0;
  const pct = (a: number, b: number) => (a + b ? round((a / (a + b)) * 100) : 0);
  return { hits, misses, held, slips, holdRate: pct(held, slips), hitRate: pct(hits, misses), medianRtMs: Math.round(median(rts)), rtSdMs: Math.round(sd) };
}
