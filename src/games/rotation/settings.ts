export const TRIAL_COUNTS = [12, 20, 32] as const;
/** Squares per shape: more squares make a shape harder to hold in mind while turning it. */
export const MIN_CELLS = 5;
export const MAX_CELLS = 8;

export const ANGLE_MODES = [
  { id: 'right', label: 'Right angles', name: 'right angles', hint: '90°, 180° or 270°' },
  { id: 'any', label: 'Any angle', name: 'any angle', hint: 'steps of 30°' },
] as const;
export type AngleMode = (typeof ANGLE_MODES)[number]['id'];

export interface RotationSettings {
  trials: number;
  cells: number;
  angles: AngleMode;
}

export const DEFAULT_SETTINGS: RotationSettings = {
  trials: 20,
  cells: 6,
  angles: 'any',
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function angleModeName(mode: AngleMode): string {
  return ANGLE_MODES.find((m) => m.id === mode)?.name ?? mode;
}

export function normalizeSettings(raw: unknown): RotationSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RotationSettings>;
  const trials = Number(r.trials);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    cells: clampInt(r.cells, MIN_CELLS, MAX_CELLS, DEFAULT_SETTINGS.cells),
    angles: ANGLE_MODES.some((m) => m.id === r.angles) ? (r.angles as AngleMode) : DEFAULT_SETTINGS.angles,
  };
}

export function describeSettings(s: RotationSettings): string {
  return `${s.trials} trials · ${s.cells} squares · ${angleModeName(s.angles)}`;
}
