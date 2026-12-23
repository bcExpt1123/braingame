export const LENGTHS = [2, 3, 4, 5, 6, 7, 8] as const;
export const SHELF_SIZES = [6, 9, 12] as const;
export const MODES = ['voice', 'text'] as const;
export type Mode = (typeof MODES)[number];
export const ROUNDS = 8;

export interface ErrandListSettings {
  length: number;
  shelf: number;
  mode: Mode;
}

export const DEFAULT_SETTINGS: ErrandListSettings = { length: 3, shelf: 9, mode: 'voice' };

export function normalizeSettings(raw: unknown): ErrandListSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof ErrandListSettings, unknown>>;
  const len = Number(r.length);
  const shelf = Number(r.shelf);
  const length = (LENGTHS as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.length;
  return {
    length,
    shelf: fitShelf((SHELF_SIZES as readonly number[]).includes(shelf) ? shelf : DEFAULT_SETTINGS.shelf, length),
    mode: MODES.find((m) => m === r.mode) ?? DEFAULT_SETTINGS.mode,
  };
}

/** A list can't be longer than the shelf: a too-small shelf grows to the next size that fits. */
export function fitShelf(shelf: number, length: number): number {
  return shelf >= length ? shelf : (SHELF_SIZES.find((s) => s >= length) ?? SHELF_SIZES[SHELF_SIZES.length - 1]);
}

export function describeSettings(s: ErrandListSettings): string {
  return `${s.length} errands · ${s.shelf} on the shelf · ${s.mode}`;
}
