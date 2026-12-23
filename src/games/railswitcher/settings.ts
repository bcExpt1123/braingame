export type TrainSpeed = 'slow' | 'normal' | 'fast';

export const STATION_COUNTS = [3, 4, 5, 6, 7, 8] as const;
export const DURATIONS = [60, 90, 120, 180] as const;
export const TRAIN_SPEEDS: readonly TrainSpeed[] = ['slow', 'normal', 'fast'];

export interface RailSwitcherSettings {
  stations: number;
  durationSec: number;
  speed: TrainSpeed;
}

export const DEFAULT_SETTINGS: RailSwitcherSettings = { stations: 5, durationSec: 90, speed: 'normal' };

export function normalizeSettings(raw: unknown): RailSwitcherSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = Number(r.stations);
  const d = Number(r.durationSec);
  return {
    stations: (STATION_COUNTS as readonly number[]).includes(n) ? n : DEFAULT_SETTINGS.stations,
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
    speed: TRAIN_SPEEDS.includes(r.speed as TrainSpeed) ? (r.speed as TrainSpeed) : DEFAULT_SETTINGS.speed,
  };
}

export function describeSettings(s: RailSwitcherSettings): string {
  return `${s.stations} stations · ${s.durationSec} s · ${s.speed} trains`;
}
