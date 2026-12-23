import { median } from '../../core/trials/stats';
import { seededRng, type Rng } from '../../core/utils/random';
import type { Brightness, CenterLevel, Distance, EdgeWatchSettings } from './settings';

/*
 * One continuous run. A disc in the middle changes color now and then: press when it turns orange
 * (on hard it sometimes turns purple: leave those). Meanwhile faint lights come on around the edge
 * at unpredictable moments: press the light key when you notice one. Everything here is pure; the
 * board feeds it times from the pausable clock.
 */

/* ---------- field ---------- */

/** The field runs from -FIELD_W to FIELD_W across and -FIELD_H to FIELD_H down. */
export const FIELD_W = 160;
export const FIELD_H = 100;
/** How far out the lights sit, as a share of the field's half width / half height. */
export const DISTANCE_SHARE: Record<Distance, number> = { near: 0.42, middle: 0.64, far: 0.86 };
/** Light opacity over the dark field. */
export const BRIGHTNESS_ALPHA: Record<Brightness, number> = { faint: 0.16, dim: 0.28, clear: 0.5 };

/* ---------- timing ---------- */

/** A light stays on this long. */
export const LIGHT_MS = 1000;
/** A light press counts for this long after the light comes on. */
export const LIGHT_WINDOW_MS = 1500;
/** Presses faster than this after onset are guesses, not reactions. */
export const MIN_RT_MS = 120;
/** Gap between one light and the next. */
export const LIGHT_GAP_MS: [number, number] = [2500, 6500];
export const FIRST_LIGHT_MS = 3000;
/** Next light at least this far round from the last, degrees. */
export const MIN_ANGLE_STEP = 50;

export interface CenterSpec {
  /** Gap between changes. */
  gapMs: [number, number];
  /** How long the change lasts, which is also the time to press. */
  windowMs: number;
  /** Share of changes that are purple (do not press). */
  lureShare: number;
}

export const CENTER: Record<CenterLevel, CenterSpec> = {
  easy: { gapMs: [2600, 4200], windowMs: 1500, lureShare: 0 },
  normal: { gapMs: [1800, 3200], windowMs: 1100, lureShare: 0 },
  hard: { gapMs: [1400, 2600], windowMs: 900, lureShare: 0.3 },
};

/* ---------- schedule ---------- */

export type LightStatus = 'pending' | 'seen' | 'missed';

export interface Light {
  id: number;
  atMs: number;
  /** Degrees, clockwise from straight up. */
  angle: number;
  x: number;
  y: number;
  status: LightStatus;
  rtMs: number | null;
}

export type CenterKind = 'go' | 'lure';
export type CenterStatus = 'pending' | 'hit' | 'missed' | 'withheld' | 'pressed';

export interface CenterChange {
  id: number;
  atMs: number;
  kind: CenterKind;
  status: CenterStatus;
  rtMs: number | null;
}

const between = (rng: Rng, [lo, hi]: [number, number]) => lo + rng() * (hi - lo);

export function lightPosition(angle: number, distance: Distance): { x: number; y: number } {
  const a = ((angle - 90) * Math.PI) / 180;
  const s = DISTANCE_SHARE[distance];
  return { x: Math.round(Math.cos(a) * s * FIELD_W * 10) / 10, y: Math.round(Math.sin(a) * s * FIELD_H * 10) / 10 };
}

/** Lights at irregular times, each far enough round from the last, all answerable before the end. */
export function makeLights(durationMs: number, distance: Distance, rng: Rng): Light[] {
  const lights: Light[] = [];
  let t = FIRST_LIGHT_MS + rng() * 1500;
  let prev = rng() * 360;
  while (t + LIGHT_WINDOW_MS <= durationMs) {
    const angle = Math.round((prev + MIN_ANGLE_STEP + rng() * (360 - 2 * MIN_ANGLE_STEP)) % 360);
    lights.push({ id: lights.length, atMs: Math.round(t), angle, ...lightPosition(angle, distance), status: 'pending', rtMs: null });
    prev = angle;
    t += between(rng, LIGHT_GAP_MS);
  }
  return lights;
}

/** Middle-task color changes; a lure never comes twice in a row. */
export function makeCenter(durationMs: number, level: CenterLevel, rng: Rng): CenterChange[] {
  const spec = CENTER[level];
  const out: CenterChange[] = [];
  let t = 1200 + rng() * 800;
  while (t + spec.windowMs <= durationMs) {
    const lastLure = out.length > 0 && out[out.length - 1].kind === 'lure';
    const kind: CenterKind = !lastLure && rng() < spec.lureShare ? 'lure' : 'go';
    out.push({ id: out.length, atMs: Math.round(t), kind, status: 'pending', rtMs: null });
    t += spec.windowMs + between(rng, spec.gapMs);
  }
  return out;
}

/* ---------- state ---------- */

export interface EwState {
  durationMs: number;
  windowMs: number;
  lights: Light[];
  center: CenterChange[];
  /** Light presses that matched no light. */
  lightFalse: number;
  /** Middle presses with no change showing. */
  centerFalse: number;
}

export function createGame(settings: EdgeWatchSettings, rng: Rng = seededRng(Date.now())): EwState {
  const durationMs = settings.durationSec * 1000;
  return {
    durationMs,
    windowMs: CENTER[settings.center].windowMs,
    lights: makeLights(durationMs, settings.distance, rng),
    center: makeCenter(durationMs, settings.center, rng),
    lightFalse: 0,
    centerFalse: 0,
  };
}

export type PressResult = { kind: 'seen'; light: Light } | { kind: 'false' } | { kind: 'hit'; change: CenterChange } | { kind: 'lure'; change: CenterChange } | { kind: 'stray' };

/** Lights showing (or fading) at time t. */
export function visibleLights(state: EwState, t: number): Light[] {
  return state.lights.filter((l) => t >= l.atMs && t < l.atMs + LIGHT_MS);
}

/** The middle change on screen at time t, if any. */
export function activeChange(state: EwState, t: number): CenterChange | null {
  return state.center.find((c) => t >= c.atMs && t < c.atMs + state.windowMs) ?? null;
}

/**
 * A light press at time t goes to the earliest light still waiting whose window covers t.
 * A press too soon after onset, or with no light open, is a false alarm.
 */
export function pressLight(state: EwState, t: number): { state: EwState; result: PressResult } {
  const i = state.lights.findIndex((l) => l.status === 'pending' && t - l.atMs >= MIN_RT_MS && t - l.atMs <= LIGHT_WINDOW_MS);
  if (i < 0) return { state: { ...state, lightFalse: state.lightFalse + 1 }, result: { kind: 'false' } };
  const light: Light = { ...state.lights[i], status: 'seen', rtMs: Math.round(t - state.lights[i].atMs) };
  const lights = state.lights.slice();
  lights[i] = light;
  return { state: { ...state, lights }, result: { kind: 'seen', light } };
}

/** A middle press during an orange change is a hit; during a purple one it is a slip; otherwise stray. */
export function pressCenter(state: EwState, t: number): { state: EwState; result: PressResult } {
  const c = activeChange(state, t);
  if (!c || c.status !== 'pending' || t - c.atMs < MIN_RT_MS) return { state: { ...state, centerFalse: state.centerFalse + 1 }, result: { kind: 'stray' } };
  const change: CenterChange = { ...c, status: c.kind === 'go' ? 'hit' : 'pressed', rtMs: Math.round(t - c.atMs) };
  const center = state.center.slice();
  center[c.id] = change;
  return { state: { ...state, center }, result: change.kind === 'go' ? { kind: 'hit', change } : { kind: 'lure', change } };
}

export type ResolveEvent = { kind: 'missed'; light: Light } | { kind: 'lapse'; change: CenterChange } | { kind: 'withheld'; change: CenterChange };

/** Closes every light and change whose window has passed by time t. */
export function resolve(state: EwState, t: number): { state: EwState; events: ResolveEvent[] } {
  const events: ResolveEvent[] = [];
  let lights = state.lights;
  let center = state.center;
  state.lights.forEach((l, i) => {
    if (l.status === 'pending' && t > l.atMs + LIGHT_WINDOW_MS) {
      if (lights === state.lights) lights = lights.slice();
      lights[i] = { ...l, status: 'missed' };
      events.push({ kind: 'missed', light: lights[i] });
    }
  });
  state.center.forEach((c, i) => {
    if (c.status === 'pending' && t >= c.atMs + state.windowMs) {
      if (center === state.center) center = center.slice();
      center[i] = { ...c, status: c.kind === 'go' ? 'missed' : 'withheld' };
      events.push(c.kind === 'go' ? { kind: 'lapse', change: center[i] } : { kind: 'withheld', change: center[i] });
    }
  });
  return events.length ? { state: { ...state, lights, center }, events } : { state, events };
}

export const isOver = (state: EwState, t: number) => t >= state.durationMs;

/** Share of the middle task done right so far: right calls over all calls, stray presses included. */
export function centerShare(state: EwState): number {
  const done = state.center.filter((c) => c.status !== 'pending');
  const right = done.filter((c) => c.status === 'hit' || c.status === 'withheld').length;
  const total = done.length + state.centerFalse;
  return total === 0 ? 1 : right / total;
}

export interface Summary {
  lights: number;
  seen: number;
  missed: number;
  falseAlarms: number;
  /** Speed bonus already summed over seen lights. */
  speedPoints: number;
  medianRtMs: number | null;
  centerShare: number;
  centerHits: number;
  centerChanges: number;
}

export const SEEN_POINTS = 20;
export const SPEED_BONUS = 10;
/** Full speed bonus at or under this reaction time, none at the end of the window. */
export const FAST_RT_MS = 400;

export function speedBonus(rtMs: number): number {
  const f = (LIGHT_WINDOW_MS - rtMs) / (LIGHT_WINDOW_MS - FAST_RT_MS);
  return Math.round(SPEED_BONUS * Math.max(0, Math.min(1, f)));
}

export function summarize(state: EwState): Summary {
  const seen = state.lights.filter((l) => l.status === 'seen');
  return {
    lights: state.lights.length,
    seen: seen.length,
    missed: state.lights.filter((l) => l.status === 'missed').length,
    falseAlarms: state.lightFalse,
    speedPoints: seen.reduce((sum, l) => sum + speedBonus(l.rtMs!), 0),
    medianRtMs: seen.length ? Math.round(median(seen.map((l) => l.rtMs!))) : null,
    centerShare: Math.round(centerShare(state) * 1000) / 1000,
    centerHits: state.center.filter((c) => c.status === 'hit').length,
    centerChanges: state.center.filter((c) => c.kind === 'go' && c.status !== 'pending').length,
  };
}
