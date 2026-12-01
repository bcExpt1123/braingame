export const ROUND_COUNTS = [10, 15, 20] as const;
export const GRID_SIZES = [4, 5, 6] as const;
export type GridSize = (typeof GRID_SIZES)[number];

export const KINDS = [
  { id: 'color', label: 'Color', hint: 'One tile is a slightly lighter or darker shade' },
  { id: 'angle', label: 'Angle', hint: 'One shape is turned a little' },
  { id: 'size', label: 'Size', hint: 'One shape is a little bigger or smaller' },
  { id: 'mixed', label: 'Mixed', hint: 'Each round picks one of the three at random' },
] as const;
export type KindSetting = (typeof KINDS)[number]['id'];

export interface OddOneSettings {
  rounds: number;
  grid: GridSize;
  kind: KindSetting;
}

export const DEFAULT_SETTINGS: OddOneSettings = { rounds: 15, grid: 5, kind: 'mixed' };

export function normalizeSettings(raw: unknown): OddOneSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<OddOneSettings>;
  const rounds = Number(r.rounds);
  const grid = Number(r.grid);
  return {
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
    grid: (GRID_SIZES as readonly number[]).includes(grid) ? (grid as GridSize) : DEFAULT_SETTINGS.grid,
    kind: KINDS.some((k) => k.id === r.kind) ? (r.kind as KindSetting) : DEFAULT_SETTINGS.kind,
  };
}

export function describeSettings(s: OddOneSettings): string {
  return `${s.rounds} rounds · ${s.grid}×${s.grid} · ${s.kind}`;
}
