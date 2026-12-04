/** Swim speed in pond widths per second. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', perSec: 0.1 },
  { id: 'normal', label: 'Normal', perSec: 0.16 },
  { id: 'fast', label: 'Fast', perSec: 0.24 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];

export const MIN_FISH = 3;
export const MAX_START_FISH = 8;
/** Most fish in a round; past it, rounds get faster instead. */
export const MAX_FISH = 12;
export const ROUND_COUNTS = [5, 8, 10, 12] as const;

export interface FishFeedSettings {
  /** Fish in the first round. */
  startFish: number;
  speed: SpeedId;
  rounds: number;
  /**
   * On: a clean round adds a fish, a round with 2+ double feeds takes one away.
   * Off: every round adds a fish.
   */
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: FishFeedSettings = {
  startFish: 4,
  speed: 'normal',
  rounds: 8,
  adaptive: true,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): FishFeedSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FishFeedSettings>;
  const rounds = Number(r.rounds);
  return {
    startFish: clampInt(r.startFish, MIN_FISH, MAX_START_FISH, DEFAULT_SETTINGS.startFish),
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function describeSettings(s: FishFeedSettings): string {
  return `from ${s.startFish} fish · ${speedOf(s.speed).label.toLowerCase()} · ${s.rounds} rounds · ${s.adaptive ? 'adaptive' : 'growing'}`;
}
