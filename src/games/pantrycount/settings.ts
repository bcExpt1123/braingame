/** Different items that can go in the box. */
export const TYPE_COUNTS = [2, 3, 4, 5] as const;
/** Items put in or taken out in one round. */
export const EVENT_COUNTS = [6, 10, 14, 20] as const;
export const ROUND_COUNTS = [6, 10, 15] as const;

export const SPEEDS = ['slow', 'normal', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];
/** How long each item is on screen while it goes in or out, ms. */
export const EVENT_MS: Record<Speed, number> = { slow: 1600, normal: 1100, fast: 700 };
/** Score multiplier for the speed. */
export const SPEED_MULT: Record<Speed, number> = { slow: 0.8, normal: 1, fast: 1.3 };

export interface PantryCountSettings {
  types: number;
  events: number;
  speed: Speed;
  rounds: number;
}

export const DEFAULT_SETTINGS: PantryCountSettings = { types: 3, events: 10, speed: 'normal', rounds: 10 };

function pick<T extends number>(list: readonly T[], raw: unknown, fallback: T): T {
  const n = Number(raw);
  return (list as readonly number[]).includes(n) ? (n as T) : fallback;
}

export function normalizeSettings(raw: unknown): PantryCountSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof PantryCountSettings, unknown>>;
  return {
    types: pick(TYPE_COUNTS, r.types, DEFAULT_SETTINGS.types),
    events: pick(EVENT_COUNTS, r.events, DEFAULT_SETTINGS.events),
    speed: SPEEDS.find((s) => s === r.speed) ?? DEFAULT_SETTINGS.speed,
    rounds: pick(ROUND_COUNTS, r.rounds, DEFAULT_SETTINGS.rounds),
  };
}

export function describeSettings(s: PantryCountSettings): string {
  return `${s.types} items · ${s.events} moves · ${s.speed} · ${s.rounds} rounds`;
}
