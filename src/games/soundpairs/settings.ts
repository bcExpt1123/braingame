export const GRIDS = [
  { id: '2x3', rows: 2, cols: 3 },
  { id: '3x4', rows: 3, cols: 4 },
  { id: '4x4', rows: 4, cols: 4 },
  { id: '4x5', rows: 4, cols: 5 },
  { id: '5x6', rows: 5, cols: 6 },
] as const;
export type GridId = (typeof GRIDS)[number]['id'];
export type SoundType = 'tones' | 'syllables';

export interface SoundPairsSettings {
  grid: GridId;
  sounds: SoundType;
}

export const DEFAULT_SETTINGS: SoundPairsSettings = { grid: '3x4', sounds: 'tones' };

export function normalizeSettings(raw: unknown): SoundPairsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SoundPairsSettings>;
  return {
    grid: GRIDS.some((g) => g.id === r.grid) ? (r.grid as GridId) : DEFAULT_SETTINGS.grid,
    sounds: r.sounds === 'tones' || r.sounds === 'syllables' ? r.sounds : DEFAULT_SETTINGS.sounds,
  };
}

export const gridOf = (id: GridId) => GRIDS.find((g) => g.id === id) ?? GRIDS[1];
export const pairCount = (id: GridId) => (gridOf(id).rows * gridOf(id).cols) / 2;

export function describeSettings(s: SoundPairsSettings): string {
  return `${s.grid.replace('x', '×')} · ${s.sounds}`;
}
