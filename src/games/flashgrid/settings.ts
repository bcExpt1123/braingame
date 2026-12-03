export const MIN_START_TILES = 3;
export const MAX_START_TILES = 6;

/** Smallest grid the game starts on; it grows from there as patterns get bigger. */
export const GRID_SIZES = [4, 5, 6, 7] as const;
export type GridSize = (typeof GRID_SIZES)[number];

export const BOARD_COUNTS = [8, 10, 12, 15] as const;

/** How long the pattern stays lit. */
export const SHOW_TIMES = [
  { id: 'long', label: 'Long', showMs: 1800 },
  { id: 'normal', label: 'Normal', showMs: 1200 },
  { id: 'short', label: 'Short', showMs: 800 },
] as const;
export type ShowTimeId = (typeof SHOW_TIMES)[number]['id'];

export interface FlashGridSettings {
  /** Lit tiles on the first board. */
  startTiles: number;
  /** Grid side on the first board (and the smallest it gets). */
  grid: GridSize;
  show: ShowTimeId;
  boards: number;
}

export const DEFAULT_SETTINGS: FlashGridSettings = {
  startTiles: 3,
  grid: 4,
  show: 'normal',
  boards: 12,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): FlashGridSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FlashGridSettings>;
  const grid = Number(r.grid);
  const boards = Number(r.boards);
  return {
    startTiles: clampInt(r.startTiles, MIN_START_TILES, MAX_START_TILES, DEFAULT_SETTINGS.startTiles),
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? (grid as GridSize) : DEFAULT_SETTINGS.grid,
    show: SHOW_TIMES.some((s) => s.id === r.show) ? (r.show as ShowTimeId) : DEFAULT_SETTINGS.show,
    boards: (BOARD_COUNTS as readonly number[]).includes(boards) ? boards : DEFAULT_SETTINGS.boards,
  };
}

export function showTimeOf(id: ShowTimeId) {
  return SHOW_TIMES.find((s) => s.id === id) ?? SHOW_TIMES[1];
}

export function describeSettings(s: FlashGridSettings): string {
  return `${s.boards} boards · from ${s.startTiles} tiles · ${s.grid}×${s.grid} · ${showTimeOf(s.show).label.toLowerCase()} show`;
}
