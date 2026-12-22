export const START_WALKERS = [2, 3, 4, 5] as const;
export const SPEEDS = ['slow', 'normal', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];
/** Seconds a walker takes to cross the board edge to edge. */
export const CROSS_SEC: Record<Speed, number> = { slow: 10, normal: 7.5, fast: 5.5 };
export const SPEED_MULT: Record<Speed, number> = { slow: 0.8, normal: 1, fast: 1.3 };
export const LENGTHS = [60, 90, 120, 180] as const;

export interface CollisionSettings {
  start: number;
  speed: Speed;
  lengthSec: number;
}

export const DEFAULT_SETTINGS: CollisionSettings = { start: 3, speed: 'normal', lengthSec: 90 };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): CollisionSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CollisionSettings, unknown>>;
  return {
    start: pick(START_WALKERS, r.start, DEFAULT_SETTINGS.start),
    speed: SPEEDS.find((s) => s === r.speed) ?? DEFAULT_SETTINGS.speed,
    lengthSec: pick(LENGTHS, r.lengthSec, DEFAULT_SETTINGS.lengthSec),
  };
}

export function describeSettings(s: CollisionSettings): string {
  return `${s.start} walkers · ${s.speed} · ${s.lengthSec} s`;
}
