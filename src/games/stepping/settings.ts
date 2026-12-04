export const ORDERS = [
  { id: 'forward', label: 'Forward', hint: 'Tap the stones in the order the hopper landed on them' },
  { id: 'reverse', label: 'Reverse', hint: 'Tap the stones from the last landing back to the first' },
] as const;
export type SteppingOrder = (typeof ORDERS)[number]['id'];

/** Time per landing while the hopper plays the path; the hop itself takes HOP_SHARE of it. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', stepMs: 1000 },
  { id: 'normal', label: 'Normal', stepMs: 750 },
  { id: 'fast', label: 'Fast', stepMs: 550 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];
export const HOP_SHARE = 0.45;

export const STONE_COUNTS = [6, 8, 10, 12, 14, 16] as const;
export const PATH_COUNTS = [8, 12, 16, 20] as const;

export const MIN_START = 2;
export const MAX_START = 6;

export interface SteppingSettings {
  /** Length of the first path. */
  startLength: number;
  stones: number;
  /** Paths per game. */
  paths: number;
  speed: SpeedId;
  order: SteppingOrder;
}

export const DEFAULT_SETTINGS: SteppingSettings = {
  startLength: 3,
  stones: 10,
  paths: 12,
  speed: 'normal',
  order: 'forward',
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function oneOf<T extends string>(value: unknown, list: readonly { id: T }[], fallback: T): T {
  return list.some((x) => x.id === value) ? (value as T) : fallback;
}

function listed(value: unknown, list: readonly number[], fallback: number): number {
  const n = Number(value);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): SteppingSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SteppingSettings>;
  return {
    startLength: clampInt(r.startLength, MIN_START, MAX_START, DEFAULT_SETTINGS.startLength),
    stones: listed(r.stones, STONE_COUNTS, DEFAULT_SETTINGS.stones),
    paths: listed(r.paths, PATH_COUNTS, DEFAULT_SETTINGS.paths),
    speed: oneOf(r.speed, SPEEDS, DEFAULT_SETTINGS.speed),
    order: oneOf(r.order, ORDERS, DEFAULT_SETTINGS.order),
  };
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function describeSettings(s: SteppingSettings): string {
  return `${s.stones} stones · ${s.paths} paths · from ${s.startLength} · ${speedOf(s.speed).label.toLowerCase()} · ${s.order}`;
}
