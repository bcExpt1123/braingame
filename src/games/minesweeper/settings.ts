export const PRESETS = {
  beginner: { label: 'Beginner', rows: 9, cols: 9, mines: 10 },
  intermediate: { label: 'Intermediate', rows: 16, cols: 16, mines: 40 },
  expert: { label: 'Expert', rows: 16, cols: 30, mines: 99 },
} as const;

export type PresetId = keyof typeof PRESETS | 'custom';
export const PRESET_IDS: PresetId[] = ['beginner', 'intermediate', 'expert', 'custom'];

export const MIN_DIM = 5;
export const MAX_DIM = 30;

export interface MinesweeperSettings {
  preset: PresetId;
  rows: number;
  cols: number;
  mines: number;
}

export const DEFAULT_SETTINGS: MinesweeperSettings = { preset: 'beginner', ...pick('beginner') };

function pick(id: keyof typeof PRESETS) {
  const { rows, cols, mines } = PRESETS[id];
  return { rows, cols, mines };
}

/** Leaves room for the 3×3 safe area around the first click. */
export function maxMines(rows: number, cols: number): number {
  return rows * cols - 9;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSettings(raw: unknown): MinesweeperSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<MinesweeperSettings>;
  const preset: PresetId = PRESET_IDS.includes(r.preset as PresetId) ? (r.preset as PresetId) : DEFAULT_SETTINGS.preset;
  if (preset !== 'custom') return { preset, ...pick(preset) };
  const rows = clampInt(r.rows, MIN_DIM, MAX_DIM, DEFAULT_SETTINGS.rows);
  const cols = clampInt(r.cols, MIN_DIM, MAX_DIM, DEFAULT_SETTINGS.cols);
  const mines = clampInt(r.mines, 1, maxMines(rows, cols), DEFAULT_SETTINGS.mines);
  return { preset, rows, cols, mines };
}

export function describeSettings(s: MinesweeperSettings): string {
  const name = s.preset === 'custom' ? 'Custom' : PRESETS[s.preset].label;
  return `${name} · ${s.rows}×${s.cols} · ${s.mines} mines`;
}
