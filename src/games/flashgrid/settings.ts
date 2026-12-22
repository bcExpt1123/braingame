export const MIN_START_TILES = 3;
export const MAX_START_TILES = 6;

/** Smallest grid the game starts on; it grows from there as patterns get bigger. */
export const GRID_SIZES = [4, 5, 6, 7] as const;

export const BOARD_COUNTS = [8, 10, 12, 15] as const;

/** How long the pattern stays lit; null = until the player presses Ready. */
export const SHOW_TIMES = [
  { id: 'long', label: 'Long', showMs: 1800 },
  { id: 'normal', label: 'Normal', showMs: 1200 },
  { id: 'short', label: 'Short', showMs: 800 },
  { id: 'unlimited', label: 'Unlimited', showMs: null },
] as const;
/** 'custom' uses the settings' own `showMs` (custom games only). */
export type ShowTimeId = (typeof SHOW_TIMES)[number]['id'] | 'custom';

/** Limits for a custom game. The most starting tiles depends on the grid: see maxTilesFor. */
export const CUSTOM = {
  minBoards: 1,
  maxBoards: 50,
  minGrid: 3,
  maxGrid: 10,
  minStartTiles: 1,
  minShowMs: 100,
  maxShowMs: 30_000,
} as const;

/** At most this share of the grid is lit, so a pattern never fills the board. */
export const MAX_FILL = 0.4;

/** Most tiles that fit a grid within MAX_FILL. */
export function maxTilesFor(grid: number): number {
  return Math.floor(grid * grid * MAX_FILL);
}

/** Row numbers and column letters around the grid. 'auto' shows them from LABELS_FROM up. */
export const LABEL_MODES = [
  { id: 'auto', label: 'Large grids' },
  { id: 'on', label: 'Always' },
  { id: 'off', label: 'Off' },
] as const;
export type LabelMode = (typeof LABEL_MODES)[number]['id'];
export const LABELS_FROM = 7;

export function showsLabels(mode: LabelMode, grid: number): boolean {
  return mode === 'on' || (mode === 'auto' && grid >= LABELS_FROM);
}

export interface FlashGridSettings {
  /** 'custom' opens up the ranges in CUSTOM. */
  mode: 'standard' | 'custom';
  /** Lit tiles on the first board. */
  startTiles: number;
  /** Grid side on the first board (and the smallest it gets). */
  grid: number;
  show: ShowTimeId;
  /** Show time in ms. Unused when `show` is 'unlimited'. */
  showMs: number;
  boards: number;
  labels: LabelMode;
}

export const DEFAULT_SETTINGS: FlashGridSettings = {
  mode: 'standard',
  startTiles: 3,
  grid: 4,
  show: 'normal',
  showMs: 1200,
  boards: 12,
  labels: 'auto',
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Settings saved before custom games existed have no `mode` or `labels` and come out as standard ones. */
export function normalizeSettings(raw: unknown): FlashGridSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FlashGridSettings>;
  const labels = LABEL_MODES.some((l) => l.id === r.labels) ? (r.labels as LabelMode) : DEFAULT_SETTINGS.labels;
  if (r.mode === 'custom') {
    const grid = clampInt(r.grid, CUSTOM.minGrid, CUSTOM.maxGrid, DEFAULT_SETTINGS.grid);
    const unlimited = r.show === 'unlimited';
    return {
      mode: 'custom',
      startTiles: clampInt(r.startTiles, CUSTOM.minStartTiles, maxTilesFor(grid), DEFAULT_SETTINGS.startTiles),
      grid,
      show: unlimited ? 'unlimited' : 'custom',
      // Unused when unlimited: one fixed value, so equal games share one score history.
      showMs: unlimited
        ? DEFAULT_SETTINGS.showMs
        : clampInt(Number(r.showMs ?? DEFAULT_SETTINGS.showMs) / 100, CUSTOM.minShowMs / 100, CUSTOM.maxShowMs / 100, DEFAULT_SETTINGS.showMs / 100) * 100,
      boards: clampInt(r.boards, CUSTOM.minBoards, CUSTOM.maxBoards, DEFAULT_SETTINGS.boards),
      labels,
    };
  }
  const grid = Number(r.grid);
  const boards = Number(r.boards);
  const show = SHOW_TIMES.find((s) => s.id === r.show) ?? SHOW_TIMES[1];
  return {
    mode: 'standard',
    startTiles: clampInt(r.startTiles, MIN_START_TILES, MAX_START_TILES, DEFAULT_SETTINGS.startTiles),
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? grid : DEFAULT_SETTINGS.grid,
    show: show.id,
    showMs: show.showMs ?? DEFAULT_SETTINGS.showMs,
    boards: (BOARD_COUNTS as readonly number[]).includes(boards) ? boards : DEFAULT_SETTINGS.boards,
    labels,
  };
}

/** How long the pattern stays lit, or null if it stays until the player is ready. */
export function showMsOf(s: FlashGridSettings): number | null {
  return s.show === 'unlimited' ? null : s.showMs;
}

export function describeSettings(s: FlashGridSettings): string {
  const show = s.show === 'custom' ? `${s.showMs / 1000} s` : SHOW_TIMES.find((t) => t.id === s.show)!.label.toLowerCase();
  const parts = [
    `${s.boards} ${s.boards === 1 ? 'board' : 'boards'}`,
    `from ${s.startTiles} ${s.startTiles === 1 ? 'tile' : 'tiles'}`,
    `${s.grid}×${s.grid}`,
    `${show} show`,
  ];
  if (s.mode === 'custom') parts.unshift('Custom');
  if (s.labels !== 'auto') parts.push(s.labels === 'on' ? 'labels on' : 'labels off');
  return parts.join(' · ');
}
