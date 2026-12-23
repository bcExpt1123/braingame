import type { Rng } from '../../core/utils/random';
import { maxTaps, type Band, type GreenhouseSettings, type Speed } from './settings';

/** Water level per second at the start, before the per-plant spread and the ramp. */
export const BASE_FILL: Record<Speed, number> = { slow: 0.12, normal: 0.17, fast: 0.24 };
/** Height of the target band at the start, as a share of the pot. */
export const BASE_BAND: Record<Band, number> = { wide: 0.22, normal: 0.15, narrow: 0.1 };
/** By the end of the round plants fill this much faster… */
export const FILL_RAMP = 0.6;
/** …their bands are this much narrower… */
export const BAND_RAMP = 0.35;
/** …and they wait this much less. */
export const PATIENCE_RAMP = 0.3;
/** How long a plant waits unwatered before it wilts, at the start (ms). */
export const PATIENCE_MS: [number, number] = [9000, 14000];
/** Empty pot after a bloom or a loss, before the next plant arrives. */
export const RESPAWN_MS = 900;

export interface Plant {
  id: number;
  /** Level gained per second of watering. */
  fill: number;
  /** Target band, as shares of the pot (0 bottom, 1 top). */
  lo: number;
  hi: number;
  patienceMs: number;
  /** Time spent waiting unwatered so far. */
  waitedMs: number;
  level: number;
}

export interface Pot {
  plant: Plant | null;
  watering: boolean;
  /** Time until the next plant arrives, when the pot is empty. */
  respawnMs: number;
}

export type Outcome = 'bloom' | 'drown' | 'wilt';

export interface GameEvent {
  kind: Outcome | 'busy' | 'start' | 'stop';
  pot: number;
  plant?: Plant;
  /** Bloom: points earned, closeness bonus and streak bonus included. */
  points?: number;
  /** Bloom: 0 at a band edge, 1 at its middle. */
  closeness?: number;
  atMs: number;
}

export interface GhState {
  pots: Pot[];
  elapsedMs: number;
  durationMs: number;
  nextId: number;
  streak: number;
  bestStreak: number;
  blooms: number;
  drowned: number;
  wilted: number;
  /** Bloom points, closeness and streak bonuses included. */
  bloomPoints: number;
  maxTaps: number;
  speed: Speed;
  band: Band;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A new plant; `progress` (0 → 1 over the round) makes later plants faster, narrower and less patient. */
export function newPlant(id: number, progress: number, speed: Speed, band: Band, rng: Rng = Math.random): Plant {
  const p = Math.min(1, Math.max(0, progress));
  const fill = BASE_FILL[speed] * (1 + FILL_RAMP * p) * lerp(0.75, 1.25, rng());
  const height = BASE_BAND[band] * (1 - BAND_RAMP * p);
  const mid = lerp(0.45, 0.82, rng());
  return {
    id,
    fill,
    lo: mid - height / 2,
    hi: mid + height / 2,
    patienceMs: Math.round(lerp(PATIENCE_MS[0], PATIENCE_MS[1], rng()) * (1 - PATIENCE_RAMP * p)),
    waitedMs: 0,
    level: 0,
  };
}

export function createGame(settings: GreenhouseSettings, rng: Rng = Math.random): GhState {
  const pots: Pot[] = [];
  for (let i = 0; i < settings.pots; i++) pots.push({ plant: newPlant(i + 1, 0, settings.speed, settings.band, rng), watering: false, respawnMs: 0 });
  return {
    pots,
    elapsedMs: 0,
    durationMs: settings.durationSec * 1000,
    nextId: settings.pots + 1,
    streak: 0,
    bestStreak: 0,
    blooms: 0,
    drowned: 0,
    wilted: 0,
    bloomPoints: 0,
    maxTaps: maxTaps(settings.pots),
    speed: settings.speed,
    band: settings.band,
  };
}

export const BLOOM_POINTS = 50;
export const CLOSENESS_BONUS = 25;
export const STREAK_BONUS = 10;
/** The streak bonus stops growing here, so one long run cannot dwarf everything else. */
export const STREAK_CAP = 10;

/** 1 at the band's middle, 0 at its edges. */
export function closeness(p: Plant): number {
  const mid = (p.lo + p.hi) / 2;
  const half = (p.hi - p.lo) / 2;
  return Math.max(0, 1 - Math.abs(p.level - mid) / half);
}

export const tapsOn = (s: GhState) => s.pots.filter((p) => p.watering).length;
export const isOver = (s: GhState) => s.elapsedMs >= s.durationMs;

function clonePots(s: GhState): Pot[] {
  return s.pots.map((p) => ({ ...p, plant: p.plant ? { ...p.plant } : null }));
}

function lose(s: GhState, i: number, kind: 'drown' | 'wilt', events: GameEvent[]) {
  const pot = s.pots[i];
  events.push({ kind, pot: i, plant: pot.plant!, atMs: s.elapsedMs });
  if (kind === 'drown') s.drowned++;
  else s.wilted++;
  s.streak = 0;
  pot.plant = null;
  pot.watering = false;
  pot.respawnMs = RESPAWN_MS;
}

/**
 * Turns a pot's tap on or off. On: refused when the pot is empty or the most taps are already
 * running. Off: in the band, the plant blooms (points, closeness bonus, streak bonus) and is
 * replaced; below it, the plant just waits.
 */
export function toggle(state: GhState, i: number): { state: GhState; event: GameEvent | null } {
  if (isOver(state)) return { state, event: null };
  const s: GhState = { ...state, pots: clonePots(state) };
  const pot = s.pots[i];
  if (!pot?.plant) return { state, event: null };
  if (!pot.watering) {
    if (tapsOn(s) >= s.maxTaps) return { state, event: { kind: 'busy', pot: i, atMs: s.elapsedMs } };
    pot.watering = true;
    return { state: s, event: { kind: 'start', pot: i, plant: pot.plant, atMs: s.elapsedMs } };
  }
  pot.watering = false;
  const p = pot.plant;
  if (p.level >= p.lo && p.level <= p.hi) {
    const c = closeness(p);
    const points = BLOOM_POINTS + Math.round(CLOSENESS_BONUS * c) + STREAK_BONUS * Math.min(s.streak, STREAK_CAP);
    s.streak++;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    s.blooms++;
    s.bloomPoints += points;
    pot.plant = null;
    pot.respawnMs = RESPAWN_MS;
    return { state: s, event: { kind: 'bloom', pot: i, plant: p, points, closeness: Math.round(c * 100) / 100, atMs: s.elapsedMs } };
  }
  return { state: s, event: { kind: 'stop', pot: i, plant: p, atMs: s.elapsedMs } };
}

/**
 * Moves the greenhouse on by `dtMs` of play time. Watered pots fill and drown past the band;
 * unwatered plants use up patience and wilt; empty pots get a new plant after a short wait.
 * Long steps are split so nothing jumps past a band.
 */
export function step(state: GhState, dtMs: number, rng: Rng = Math.random): { state: GhState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  const s: GhState = { ...state, pots: clonePots(state) };
  let left = Math.min(Math.max(0, dtMs), s.durationMs - s.elapsedMs);
  while (left > 0) {
    const dt = Math.min(left, 20);
    left -= dt;
    s.elapsedMs += dt;
    s.pots.forEach((pot, i) => {
      if (!pot.plant) {
        pot.respawnMs -= dt;
        if (pot.respawnMs <= 0) {
          pot.plant = newPlant(s.nextId++, s.elapsedMs / s.durationMs, s.speed, s.band, rng);
          pot.respawnMs = 0;
        }
        return;
      }
      const p = pot.plant;
      if (pot.watering) {
        p.level = Math.min(1, p.level + (p.fill * dt) / 1000);
        if (p.level > p.hi) lose(s, i, 'drown', events);
      } else {
        p.waitedMs += dt;
        if (p.waitedMs >= p.patienceMs) lose(s, i, 'wilt', events);
      }
    });
  }
  return { state: s, events };
}

export interface Summary {
  blooms: number;
  drowned: number;
  wilted: number;
  bestStreak: number;
  bloomPoints: number;
}

export const summarize = (s: GhState): Summary => ({ blooms: s.blooms, drowned: s.drowned, wilted: s.wilted, bestStreak: s.bestStreak, bloomPoints: s.bloomPoints });
