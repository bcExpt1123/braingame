export type Brightness = 'faint' | 'dim' | 'clear';
export type Distance = 'near' | 'middle' | 'far';
export type CenterLevel = 'easy' | 'normal' | 'hard';

export const BRIGHTNESSES: readonly Brightness[] = ['faint', 'dim', 'clear'];
export const DISTANCES: readonly Distance[] = ['near', 'middle', 'far'];
export const DURATIONS = [60, 90, 120] as const;
export const CENTER_LEVELS: readonly CenterLevel[] = ['easy', 'normal', 'hard'];

export interface EdgeWatchSettings {
  brightness: Brightness;
  distance: Distance;
  durationSec: number;
  center: CenterLevel;
}

export const DEFAULT_SETTINGS: EdgeWatchSettings = { brightness: 'dim', distance: 'middle', durationSec: 90, center: 'normal' };

function pick<T>(list: readonly T[], v: unknown, fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}

export function normalizeSettings(raw: unknown): EdgeWatchSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    brightness: pick(BRIGHTNESSES, r.brightness, DEFAULT_SETTINGS.brightness),
    distance: pick(DISTANCES, r.distance, DEFAULT_SETTINGS.distance),
    durationSec: pick(DURATIONS as readonly number[], Number(r.durationSec), DEFAULT_SETTINGS.durationSec),
    center: pick(CENTER_LEVELS, r.center, DEFAULT_SETTINGS.center),
  };
}

export function describeSettings(s: EdgeWatchSettings): string {
  return `${s.brightness} lights · ${s.distance} · ${s.durationSec} s · ${s.center} middle task`;
}
