export const POT_COUNTS = [2, 3, 4, 5] as const;
export const DURATIONS = [60, 90, 120] as const;
export type Speed = 'slow' | 'normal' | 'fast';
export const SPEEDS: Speed[] = ['slow', 'normal', 'fast'];
export type Band = 'wide' | 'normal' | 'narrow';
export const BANDS: Band[] = ['wide', 'normal', 'narrow'];

export interface GreenhouseSettings {
  pots: number;
  durationSec: number;
  speed: Speed;
  band: Band;
}

export const DEFAULT_SETTINGS: GreenhouseSettings = { pots: 3, durationSec: 90, speed: 'normal', band: 'normal' };

export function normalizeSettings(raw: unknown): GreenhouseSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown, list: readonly number[], d: number) => (list.includes(Number(v)) ? Number(v) : d);
  return {
    pots: pick(r.pots, POT_COUNTS, DEFAULT_SETTINGS.pots),
    durationSec: pick(r.durationSec, DURATIONS, DEFAULT_SETTINGS.durationSec),
    speed: SPEEDS.includes(r.speed as Speed) ? (r.speed as Speed) : DEFAULT_SETTINGS.speed,
    band: BANDS.includes(r.band as Band) ? (r.band as Band) : DEFAULT_SETTINGS.band,
  };
}

/** Taps that can run at once: one fewer than the pots, so you have to choose. */
export const maxTaps = (pots: number) => Math.max(1, pots - 1);

export function describeSettings(s: GreenhouseSettings): string {
  return `${s.pots} pots · ${s.durationSec} s · ${s.speed} · ${s.band} band`;
}
