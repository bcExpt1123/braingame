export const LANE_COUNTS = [3, 4, 5] as const;
export const LENGTHS_SEC = [60, 90, 120, 180] as const;
/** Speed at the start, in track units per second. */
export const START_SPEEDS = [
  { id: 'slow', label: 'Slow', unitsPerSec: 140 },
  { id: 'medium', label: 'Medium', unitsPerSec: 190 },
  { id: 'fast', label: 'Fast', unitsPerSec: 240 },
] as const;
export type StartSpeed = (typeof START_SPEEDS)[number]['id'];

/** The speed grows evenly from ×1 at the start to this at the end. */
export const END_SPEED_FACTOR = 2;
/** With reduced motion on, the track moves at this steady speed instead. */
export const REDUCED_MOTION_SPEED = 120;

export interface LaneDodgerSettings {
  lanes: number;
  lengthSec: number;
  startSpeed: StartSpeed;
}

export const DEFAULT_SETTINGS: LaneDodgerSettings = {
  lanes: 3,
  lengthSec: 60,
  startSpeed: 'medium',
};

export function normalizeSettings(raw: unknown): LaneDodgerSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LaneDodgerSettings>;
  const lanes = Number(r.lanes);
  const len = Number(r.lengthSec);
  return {
    lanes: (LANE_COUNTS as readonly number[]).includes(lanes) ? lanes : DEFAULT_SETTINGS.lanes,
    lengthSec: (LENGTHS_SEC as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.lengthSec,
    startSpeed: START_SPEEDS.some((s) => s.id === r.startSpeed) ? (r.startSpeed as StartSpeed) : DEFAULT_SETTINGS.startSpeed,
  };
}

/** Track speed after `playedMs`, in units per second. */
export function speedAt(s: LaneDodgerSettings, playedMs: number, capped = false): number {
  if (capped) return REDUCED_MOTION_SPEED;
  const v0 = START_SPEEDS.find((x) => x.id === s.startSpeed)!.unitsPerSec;
  const t = Math.min(1, Math.max(0, playedMs / (s.lengthSec * 1000)));
  return v0 * (1 + (END_SPEED_FACTOR - 1) * t);
}

export function describeSettings(s: LaneDodgerSettings): string {
  return `${s.lanes} lanes · ${s.lengthSec} s · ${s.startSpeed} start`;
}
