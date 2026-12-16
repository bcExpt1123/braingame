export const SPEEDS = [
  { id: 'slow', label: 'Slow', unitsPerSec: 90 },
  { id: 'medium', label: 'Medium', unitsPerSec: 130 },
  { id: 'fast', label: 'Fast', unitsPerSec: 175 },
] as const;
export type Speed = (typeof SPEEDS)[number]['id'];

export const LENGTHS_SEC = [60, 90, 120] as const;

/** Seconds between signs: a random gap in [min, max]. */
export const FREQUENCIES = [
  { id: 'low', label: 'Few', minSec: 2.6, maxSec: 3.6 },
  { id: 'medium', label: 'Some', minSec: 1.8, maxSec: 2.6 },
  { id: 'high', label: 'Many', minSec: 1.1, maxSec: 1.7 },
] as const;
export type Frequency = (typeof FREQUENCIES)[number]['id'];

/** With reduced motion on, the road never scrolls faster than this (units/s). */
export const REDUCED_MOTION_SPEED = 70;

export interface DriveSpotSettings {
  speed: Speed;
  lengthSec: number;
  frequency: Frequency;
}

export const DEFAULT_SETTINGS: DriveSpotSettings = {
  speed: 'medium',
  lengthSec: 60,
  frequency: 'medium',
};

export function normalizeSettings(raw: unknown): DriveSpotSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<DriveSpotSettings>;
  const len = Number(r.lengthSec);
  return {
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as Speed) : DEFAULT_SETTINGS.speed,
    lengthSec: (LENGTHS_SEC as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.lengthSec,
    frequency: FREQUENCIES.some((f) => f.id === r.frequency) ? (r.frequency as Frequency) : DEFAULT_SETTINGS.frequency,
  };
}

export function speedOf(s: DriveSpotSettings, capped = false): number {
  const v = SPEEDS.find((x) => x.id === s.speed)!.unitsPerSec;
  return capped ? Math.min(v, REDUCED_MOTION_SPEED) : v;
}

export function frequencyOf(s: DriveSpotSettings) {
  return FREQUENCIES.find((f) => f.id === s.frequency)!;
}

export function describeSettings(s: DriveSpotSettings): string {
  return `${s.speed} · ${s.lengthSec} s · ${frequencyOf(s).label.toLowerCase()} signs`;
}
