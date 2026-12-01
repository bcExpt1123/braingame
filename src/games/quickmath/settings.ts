export const MODES = [
  { id: 'add', label: '+', name: 'Addition' },
  { id: 'sub', label: '−', name: 'Subtraction' },
  { id: 'mul', label: '×', name: 'Multiplication' },
  { id: 'div', label: '÷', name: 'Division' },
  { id: 'mixed', label: 'Mixed', name: 'Mixed' },
  { id: 'missing', label: '? Missing', name: 'Missing number' },
] as const;
export type MathMode = (typeof MODES)[number]['id'];

export const DURATIONS = [30, 60, 90, 120] as const;
export const MIN_LEVEL = 1;
/** Highest starting level the form offers. */
export const MAX_START_LEVEL = 5;
/** Highest level the ramp can reach. */
export const MAX_LEVEL = 10;

export interface QuickMathSettings {
  mode: MathMode;
  /** Round length in seconds. */
  durationSec: number;
  /** Level of the first problem; it rises as you answer correctly. */
  startLevel: number;
}

export const DEFAULT_SETTINGS: QuickMathSettings = {
  mode: 'mixed',
  durationSec: 60,
  startLevel: 1,
};

export function modeName(mode: MathMode): string {
  return MODES.find((m) => m.id === mode)?.name ?? mode;
}

export function normalizeSettings(raw: unknown): QuickMathSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<QuickMathSettings>;
  const duration = Number(r.durationSec);
  const level = Number(r.startLevel);
  return {
    mode: MODES.some((m) => m.id === r.mode) ? (r.mode as MathMode) : DEFAULT_SETTINGS.mode,
    durationSec: (DURATIONS as readonly number[]).includes(duration) ? duration : DEFAULT_SETTINGS.durationSec,
    startLevel: Number.isFinite(level)
      ? Math.min(MAX_START_LEVEL, Math.max(MIN_LEVEL, Math.round(level)))
      : DEFAULT_SETTINGS.startLevel,
  };
}

export function describeSettings(s: QuickMathSettings): string {
  return `${modeName(s.mode)} · ${s.durationSec} s · from level ${s.startLevel}`;
}
