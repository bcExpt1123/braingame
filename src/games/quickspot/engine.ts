import { median } from '../../core/trials/stats';
import { pickUnique, randomInt, shuffle, type Rng } from '../../core/utils/random';
import { lengthOf, speedOf, type QuickSpotSettings } from './settings';

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'heart'] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = [
  { id: 'red', hex: '#ef4444' },
  { id: 'blue', hex: '#3b82f6' },
  { id: 'green', hex: '#22c55e' },
  { id: 'orange', hex: '#f59e0b' },
  { id: 'purple', hex: '#a855f7' },
] as const;
export type Color = (typeof COLORS)[number]['id'];

export interface Item {
  shape: Shape;
  color: Color;
}

/** An object on the strip: x is its distance along the strip, y a small nudge up or down. */
export interface Placed extends Item {
  x: number;
  y: number;
}

export type Question =
  | { kind: 'seen'; probe: Item; answer: boolean }
  | { kind: 'count'; by: 'shape' | 'color'; value: string; answer: number; options: number[] };

export interface Round {
  items: Placed[];
  /** Total strip length in view units. */
  length: number;
  question: Question;
}

/** The visible window is 600 view units wide. */
export const VIEW_W = 600;
export const GAP_MIN = 58;
export const GAP_MAX = 112;
export const POINTS = 50;
/** Time to answer once the strip has passed. */
export const ANSWER_LIMIT_MS = 10000;

export interface RoundRecord {
  kind: Question['kind'];
  given: boolean | number | null;
  correct: boolean;
  rtMs: number;
}

export interface QuickSpotState {
  settings: QuickSpotSettings;
  rounds: Round[];
  records: RoundRecord[];
}

export const ALL_ITEMS: Item[] = SHAPES.flatMap((shape) => COLORS.map((c) => ({ shape, color: c.id })));
export const sameItem = (a: Item, b: Item) => a.shape === b.shape && a.color === b.color;
export const colorHex = (c: Color) => COLORS.find((x) => x.id === c)?.hex ?? '#888';
export const itemName = (i: Item) => `${i.color} ${i.shape}`;
export const plural = (shape: string) => `${shape}s`;

/** Lays items out along the strip with uneven gaps. */
function place(items: Item[], rng: Rng): { items: Placed[]; length: number } {
  let x = 0;
  const placed = items.map((it) => {
    const p = { ...it, x, y: Math.round((rng() - 0.5) * 30) };
    x += GAP_MIN + randomInt(GAP_MAX - GAP_MIN + 1, rng);
    return p;
  });
  return { items: placed, length: x };
}

/**
 * Seen it? The strip uses 12 of the 30 shape/color pairs. A "no" probe is one of the other pairs but shares
 * its shape or color with something on the strip, so a vague impression is not enough.
 */
function seenRound(count: number, rng: Rng): Omit<Round, 'length' | 'items'> & { list: Item[] } {
  const pool = pickUnique(ALL_ITEMS, 12, rng);
  const list = Array.from({ length: count }, (_, i) => (i < pool.length ? pool[i] : pool[randomInt(pool.length, rng)]));
  const used = shuffle(list, rng);
  const yes = rng() < 0.5;
  let probe: Item;
  if (yes) probe = used[randomInt(used.length, rng)];
  else {
    const outside = ALL_ITEMS.filter((a) => !used.some((u) => sameItem(u, a)) && used.some((u) => u.shape === a.shape || u.color === a.color));
    probe = outside[randomInt(outside.length, rng)];
  }
  return { list: used, question: { kind: 'seen', probe, answer: yes } };
}

/** How many? Exactly `answer` items have the asked-about shape (or color); the rest do not. */
function countRound(count: number, rng: Rng): Omit<Round, 'length' | 'items'> & { list: Item[] } {
  const by = rng() < 0.5 ? 'shape' : 'color';
  const value = by === 'shape' ? SHAPES[randomInt(SHAPES.length, rng)] : COLORS[randomInt(COLORS.length, rng)].id;
  const has = (it: Item) => (by === 'shape' ? it.shape === value : it.color === value);
  const yes = ALL_ITEMS.filter(has);
  const no = ALL_ITEMS.filter((it) => !has(it));
  const max = Math.max(3, Math.min(8, Math.floor(count / 3)));
  const answer = 2 + randomInt(max - 1, rng);
  const list = shuffle(
    Array.from({ length: count }, (_, i) => (i < answer ? yes[randomInt(yes.length, rng)] : no[randomInt(no.length, rng)])),
    rng,
  );
  const low = Math.max(0, answer - randomInt(4, rng));
  const options = [low, low + 1, low + 2, low + 3];
  return { list, question: { kind: 'count', by, value, answer, options } };
}

export function makeRound(settings: QuickSpotSettings, kind: Question['kind'], rng: Rng = Math.random): Round {
  const count = lengthOf(settings.length).items;
  const r = kind === 'seen' ? seenRound(count, rng) : countRound(count, rng);
  const { items, length } = place(r.list, rng);
  return { items, length, question: r.question };
}

export function createGame(settings: QuickSpotSettings, rng: Rng = Math.random): QuickSpotState {
  // Mixed: half and half, in random order.
  const kinds: Question['kind'][] =
    settings.questions === 'mixed'
      ? shuffle(
          Array.from({ length: settings.rounds }, (_, i) => (i % 2 ? 'count' : 'seen')),
          rng,
        )
      : Array<Question['kind']>(settings.rounds).fill(settings.questions);
  return { settings, rounds: kinds.map((k) => makeRound(settings, k, rng)), records: [] };
}

/** How long the strip takes to scroll fully past the window, ms. */
export function scrollMs(round: Round, settings: QuickSpotSettings): number {
  return Math.round(((VIEW_W + round.length + 60) / speedOf(settings.speed).unitsPerSec) * 1000);
}

export const currentRound = (s: QuickSpotState): Round | undefined => s.rounds[s.records.length];
export const isDone = (s: QuickSpotState) => s.records.length >= s.rounds.length;

/** A new strip for the current round, with the same kind of question (after a pause: the same strip would be seen twice). */
export function redeal(s: QuickSpotState, rng: Rng = Math.random): QuickSpotState {
  const r = currentRound(s);
  if (!r) return s;
  const rounds = s.rounds.slice();
  rounds[s.records.length] = makeRound(s.settings, r.question.kind, rng);
  return { ...s, rounds };
}

export function answer(s: QuickSpotState, given: boolean | number | null, rtMs: number) {
  const r = currentRound(s);
  if (!r) return null;
  const correct = given != null && given === r.question.answer;
  const record: RoundRecord = { kind: r.question.kind, given, correct, rtMs: Math.round(rtMs) };
  const next = { ...s, records: [...s.records, record] };
  return { state: next, record, round: r, done: isDone(next) };
}

export interface QuickSpotSummary {
  correct: number;
  wrong: number;
  timeouts: number;
  accuracy: number;
  seenRight: number;
  seenTotal: number;
  countRight: number;
  countTotal: number;
  medianRtMs: number;
}

export function summarize(s: QuickSpotState): QuickSpotSummary {
  const r = s.records;
  const right = r.filter((x) => x.correct);
  const timeouts = r.filter((x) => x.given == null).length;
  return {
    correct: right.length,
    wrong: r.length - right.length - timeouts,
    timeouts,
    accuracy: r.length ? Math.round((right.length / r.length) * 100) : 0,
    seenRight: right.filter((x) => x.kind === 'seen').length,
    seenTotal: r.filter((x) => x.kind === 'seen').length,
    countRight: right.filter((x) => x.kind === 'count').length,
    countTotal: r.filter((x) => x.kind === 'count').length,
    medianRtMs: Math.round(median(right.map((x) => x.rtMs))),
  };
}

export function questionText(q: Question): string {
  if (q.kind === 'seen') return `Did a ${itemName(q.probe)} go by?`;
  return q.by === 'shape' ? `How many ${plural(q.value)} went by?` : `How many ${q.value} things went by?`;
}
