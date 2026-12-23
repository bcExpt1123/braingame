import { median, round } from '../../core/trials/stats';
import { randomInt, shuffle, type Rng } from '../../core/utils/random';
import type { SoundSightSettings } from './settings';

export const COLORS = ['red', 'blue', 'green', 'gold'] as const;
export const SHAPES = ['circle', 'square', 'triangle', 'star'] as const;
export type Dim = 'color' | 'shape';
export const DIMS: readonly Dim[] = ['color', 'shape'];
export const other = (d: Dim): Dim => (d === 'color' ? 'shape' : 'color');

export interface Look {
  color: number;
  shape: number;
}

export interface Trial {
  /** The dimension spoken aloud: the one that counts. */
  cue: Dim;
  /** The word printed on the card. */
  printed: Dim;
  conflict: boolean;
  card: Look;
  /** Four answer tiles. */
  options: Look[];
  /** Index of the tile that matches the card on the cue dimension. */
  answer: number;
  /** Index of the tile that matches on the other dimension instead. */
  lure: number;
}

export type Result = 'right' | 'wrong' | 'timeout';
export interface Response {
  result: Result;
  picked: number | null;
  /** Picked the tile matching the other dimension. */
  lure: boolean;
  rtMs: number | null;
}

const diff = (n: number, not: number, rng: Rng) => (not + 1 + randomInt(n - 1, rng)) % n;

/**
 * Tiles: one shares the card's value on the cue dimension (and not the other), one shares only the other
 * dimension (the lure), and two share neither. All four are different.
 */
export function makeOptions(card: Look, cue: Dim, rng: Rng = Math.random): { options: Look[]; answer: number; lure: number } {
  const n = (d: Dim) => (d === 'color' ? COLORS.length : SHAPES.length);
  const o = other(cue);
  const right: Look = { ...card, [o]: diff(n(o), card[o], rng) };
  const lure: Look = { ...card, [cue]: diff(n(cue), card[cue], rng) };
  const fillers: Look[] = [];
  const key = (l: Look) => `${l.color}-${l.shape}`;
  const used = new Set([key(right), key(lure)]);
  while (fillers.length < 2) {
    const f: Look = { color: diff(COLORS.length, card.color, rng), shape: diff(SHAPES.length, card.shape, rng) };
    if (used.has(key(f))) continue;
    used.add(key(f));
    fillers.push(f);
  }
  const order = shuffle([0, 1, 2, 3], rng);
  const all = [right, lure, ...fillers];
  const options = order.map((i) => all[i]);
  return { options, answer: order.indexOf(0), lure: order.indexOf(1) };
}

/** round(trials × conflict%) conflict cards; the cue is color on half the cards and shape on the other half, all shuffled. */
export function buildTrials(s: SoundSightSettings, rng: Rng = Math.random): Trial[] {
  const conflicts = Math.round((s.trials * s.conflictPct) / 100);
  const conflictFlags = shuffle(
    Array.from({ length: s.trials }, (_, i) => i < conflicts),
    rng,
  );
  const cues = shuffle(
    Array.from({ length: s.trials }, (_, i) => DIMS[i % 2]),
    rng,
  );
  let prev: Look | null = null;
  return cues.map((cue, i) => {
    let card: Look;
    do card = { color: randomInt(COLORS.length, rng), shape: randomInt(SHAPES.length, rng) };
    while (prev && card.color === prev.color && card.shape === prev.shape);
    prev = card;
    const conflict = conflictFlags[i];
    return { cue, printed: conflict ? other(cue) : cue, conflict, card, ...makeOptions(card, cue, rng) };
  });
}

export function respond(t: Trial, picked: number | null, rtMs: number | null): Response {
  if (picked == null) return { result: 'timeout', picked: null, lure: false, rtMs: null };
  return { result: picked === t.answer ? 'right' : 'wrong', picked, lure: picked === t.lure, rtMs: rtMs == null ? null : Math.max(0, Math.round(rtMs)) };
}

export const lookName = (l: Look) => `${COLORS[l.color]} ${SHAPES[l.shape]}`;

export interface SoundSightSummary {
  answered: number;
  right: number;
  wrong: number;
  timeouts: number;
  /** Wrong picks that matched the other dimension. */
  lurePicks: number;
  accuracy: number;
  /** Accuracy on cards whose printed word agreed with the cue, and on conflict cards; null when there were none. */
  sameAccuracy: number | null;
  conflictAccuracy: number | null;
  medianRtMs: number;
}

export function summarize(trials: readonly Trial[], responses: readonly Response[]): SoundSightSummary {
  const pct = (rs: Response[]) => (rs.length ? round((rs.filter((r) => r.result === 'right').length / rs.length) * 100) : null);
  const same = responses.filter((_, i) => !trials[i].conflict);
  const conf = responses.filter((_, i) => trials[i].conflict);
  const rts = responses.filter((r) => r.result === 'right').map((r) => r.rtMs ?? 0);
  const right = responses.filter((r) => r.result === 'right').length;
  return {
    answered: responses.length,
    right,
    wrong: responses.filter((r) => r.result === 'wrong').length,
    timeouts: responses.filter((r) => r.result === 'timeout').length,
    lurePicks: responses.filter((r) => r.lure).length,
    accuracy: responses.length ? round((right / responses.length) * 100) : 0,
    sameAccuracy: pct(same),
    conflictAccuracy: pct(conf),
    medianRtMs: Math.round(median(rts)),
  };
}
