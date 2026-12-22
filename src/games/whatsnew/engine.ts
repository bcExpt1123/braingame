import { median, round } from '../../core/trials/stats';
import { shuffle, type Rng } from '../../core/utils/random';
import { perObjectMs, type StudyTime, type WhatsNewSettings } from './settings';

/*
 * A scene of objects on a grid of spots. Study it; it hides for a moment and comes back with one
 * new object. Tap the new one. Every object stays where it is and the new one stays too, so the
 * scene keeps growing round after round.
 */

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'hexagon', 'heart', 'cross'] as const;
export const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'] as const;
export type Shape = (typeof SHAPES)[number];

export const COLS = 6;
export const ROWS = 5;
export const SLOTS = COLS * ROWS;

/** Blank between the study view and the pick view, ms. */
export const BLANK_MS = 800;
/** Least study time, however few objects. */
export const MIN_STUDY_MS = 1500;
/** Time to pick the new object. */
export const PICK_LIMIT_MS = 10_000;
/** Points for a right pick: this many per object in the scene. */
export const POINTS_PER_OBJECT = 10;

export interface Item {
  shape: Shape;
  color: string;
  slot: number;
}

export interface RoundRecord {
  /** Objects on screen when picking, the new one included. */
  size: number;
  added: Item;
  /** Slot tapped; null when time ran out. */
  given: number | null;
  correct: boolean;
  rtMs: number;
  points: number;
}

export interface WhatsNewState {
  study: StudyTime;
  /** The scene at the start. */
  initial: Item[];
  /** One new object per round, in order. */
  added: Item[];
  records: RoundRecord[];
}

/** The scene before the current round's object is added. */
export function sceneBefore(s: WhatsNewState): Item[] {
  return [...s.initial, ...s.added.slice(0, s.records.length)];
}

export const currentAdded = (s: WhatsNewState): Item | undefined => s.added[s.records.length];
export const isDone = (s: WhatsNewState) => s.records.length >= s.added.length;

export function studyMs(study: StudyTime, objects: number): number {
  return Math.max(MIN_STUDY_MS, perObjectMs(study) * objects);
}

/** Unique objects (no two alike) on distinct spots: the starting scene and one addition per round. */
export function createGame(settings: WhatsNewSettings, rng: Rng = Math.random): WhatsNewState {
  const kinds = shuffle(
    SHAPES.flatMap((shape) => COLORS.map((color) => ({ shape, color }))),
    rng,
  );
  const slots = shuffle(
    Array.from({ length: SLOTS }, (_, i) => i),
    rng,
  );
  const total = Math.min(SLOTS, settings.start + settings.rounds);
  const items = Array.from({ length: total }, (_, i) => ({ ...kinds[i], slot: slots[i] }));
  return { study: settings.study, initial: items.slice(0, settings.start), added: items.slice(settings.start), records: [] };
}

/**
 * After a pause the round starts again from the study view with a different new object on a
 * different free spot: the same one would be found by comparing the replayed study view with the
 * pick view already seen. Keeps every object unique.
 */
export function redeal(state: WhatsNewState, rng: Rng = Math.random): WhatsNewState {
  const added = currentAdded(state);
  if (!added) return state;
  const all = [...state.initial, ...state.added];
  const kinds = SHAPES.flatMap((shape) => COLORS.map((color) => ({ shape, color }))).filter((k) => !all.some((it) => it.shape === k.shape && it.color === k.color));
  const slots = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => !all.some((it) => it.slot === i));
  if (!kinds.length || !slots.length) return state;
  const next = { ...shuffle(kinds, rng)[0], slot: shuffle(slots, rng)[0] };
  const list = state.added.slice();
  list[state.records.length] = next;
  return { ...state, added: list };
}

/** Picks the object at `slot` (null: time ran out). Empty spots and taps off the grid are ignored. */
export function pick(state: WhatsNewState, slot: number | null, rtMs: number): { state: WhatsNewState; record: RoundRecord } | null {
  const added = currentAdded(state);
  if (!added) return null;
  const scene = [...sceneBefore(state), added];
  if (slot != null && !scene.some((it) => it.slot === slot)) return null;
  const correct = slot === added.slot;
  const record: RoundRecord = { size: scene.length, added, given: slot, correct, rtMs: Math.max(0, Math.round(rtMs)), points: correct ? POINTS_PER_OBJECT * scene.length : 0 };
  return { state: { ...state, records: [...state.records, record] }, record };
}

export interface WhatsNewSummary {
  rounds: number;
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  points: number;
  /** Biggest scene in which the new object was found. */
  bestSize: number;
  medianRtMs: number;
}

export function summarize(state: WhatsNewState): WhatsNewSummary {
  const r = state.records;
  const right = r.filter((x) => x.correct);
  return {
    rounds: r.length,
    correct: right.length,
    wrong: r.filter((x) => !x.correct && x.given != null).length,
    timeouts: r.filter((x) => x.given == null).length,
    accuracy: r.length ? round((right.length / r.length) * 100) : 0,
    points: right.reduce((a, x) => a + x.points, 0),
    bestSize: right.reduce((a, x) => Math.max(a, x.size), 0),
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
  };
}

export const itemName = (it: { shape: Shape; color: string }) => `${COLOR_NAMES[it.color] ?? ''} ${it.shape}`.trim();
const COLOR_NAMES: Record<string, string> = { '#ef4444': 'red', '#f59e0b': 'orange', '#22c55e': 'green', '#3b82f6': 'blue', '#a855f7': 'purple', '#ec4899': 'pink' };
