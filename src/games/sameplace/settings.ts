/** Round length, seconds. */
export const DURATIONS = [45, 60, 90] as const;
/** Squares per side of the grid. */
export const GRID_SIZES = [2, 3, 4] as const;
export type GridSize = (typeof GRID_SIZES)[number];

/** Share of shapes that show up in the same spot as the one before. */
export const SAME_PLACE_PCT = 50;
/** With distractor shapes on, share of shapes that look the same as the one before, whatever the spot. */
export const SAME_SHAPE_PCT = 50;

/** How long the very first shape stays up: there is nothing before it to compare. */
export const FIRST_MS = 1200;
/** Each later shape flashes this long. You can answer while it shows or after it is gone. */
export const FLASH_MS = 600;
/** Blank gap between an answer and the next shape, so a repeat is seen as a new flash. */
export const GAP_MS = 250;

export interface SamePlaceSettings {
  durationSec: number;
  grid: GridSize;
  /** On: the shape changes too and must be ignored. Off: always the same circle. */
  distractors: boolean;
}

export const DEFAULT_SETTINGS: SamePlaceSettings = {
  durationSec: 60,
  grid: 3,
  distractors: true,
};

export function normalizeSettings(raw: unknown): SamePlaceSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SamePlaceSettings>;
  const duration = Number(r.durationSec);
  const grid = Number(r.grid);
  return {
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? (grid as GridSize) : DEFAULT_SETTINGS.grid,
    distractors: typeof r.distractors === 'boolean' ? r.distractors : DEFAULT_SETTINGS.distractors,
  };
}

export function describeSettings(s: SamePlaceSettings): string {
  return `${s.durationSec} s · ${s.grid}×${s.grid} · ${s.distractors ? 'changing shapes' : 'one shape'}`;
}
