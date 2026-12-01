export const MODES = [
  { id: 'squares', label: 'Squares', hint: 'Squares light up on a grid; tap them back' },
  { id: 'digits', label: 'Digits', hint: 'Digits are shown one by one; type them back' },
] as const;
export type SequenceMode = (typeof MODES)[number]['id'];

export const GRID_SIZES = [3, 4] as const;
export type GridSize = (typeof GRID_SIZES)[number];

export const ORDERS = [
  { id: 'forward', label: 'Forward', hint: 'Repeat the sequence in the order shown' },
  { id: 'backward', label: 'Backward', hint: 'Repeat the sequence from last to first' },
] as const;
export type SequenceOrder = (typeof ORDERS)[number]['id'];

/** Time per item while the sequence plays; each item is lit for LIT_SHARE of it. */
export const SPEEDS = [
  { id: 'slow', label: 'Slow', stepMs: 1000 },
  { id: 'normal', label: 'Normal', stepMs: 800 },
  { id: 'fast', label: 'Fast', stepMs: 600 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];
export const LIT_SHARE = 0.7;

export const MIN_START = 2;
export const MAX_START = 5;
export const MIN_LIVES = 1;
export const MAX_LIVES = 3;

export interface SequenceSettings {
  mode: SequenceMode;
  /** Grid side for squares mode (3×3 or 4×4). */
  grid: GridSize;
  order: SequenceOrder;
  /** Length of the first sequence. */
  startLength: number;
  /** Mistakes allowed before the game ends. */
  lives: number;
  speed: SpeedId;
}

export const DEFAULT_SETTINGS: SequenceSettings = {
  mode: 'squares',
  grid: 3,
  order: 'forward',
  startLength: 3,
  lives: 2,
  speed: 'normal',
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function oneOf<T extends string>(value: unknown, list: readonly { id: T }[], fallback: T): T {
  return list.some((x) => x.id === value) ? (value as T) : fallback;
}

export function normalizeSettings(raw: unknown): SequenceSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SequenceSettings>;
  const grid = Number(r.grid);
  return {
    mode: oneOf(r.mode, MODES, DEFAULT_SETTINGS.mode),
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? (grid as GridSize) : DEFAULT_SETTINGS.grid,
    order: oneOf(r.order, ORDERS, DEFAULT_SETTINGS.order),
    startLength: clampInt(r.startLength, MIN_START, MAX_START, DEFAULT_SETTINGS.startLength),
    lives: clampInt(r.lives, MIN_LIVES, MAX_LIVES, DEFAULT_SETTINGS.lives),
    speed: oneOf(r.speed, SPEEDS, DEFAULT_SETTINGS.speed),
  };
}

export function speedOf(id: SpeedId) {
  return SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];
}

export function describeSettings(s: SequenceSettings): string {
  const what = s.mode === 'squares' ? `squares ${s.grid}×${s.grid}` : 'digits';
  return `${what} · ${s.order} · from ${s.startLength} · ${s.lives} ${s.lives === 1 ? 'life' : 'lives'} · ${speedOf(s.speed).label.toLowerCase()}`;
}
