/** Notes in the first melody; it grows by one after each melody tapped back in full. */
export const START_LENGTHS = [3, 4, 5, 6] as const;
export const MAX_LENGTH = 12;
export const ROUNDS = 10;

export const TEMPOS = ['slow', 'medium', 'fast'] as const;
export type Tempo = (typeof TEMPOS)[number];
export const BPM: Record<Tempo, number> = { slow: 76, medium: 96, fast: 116 };

export const TOLERANCES = ['loose', 'normal', 'tight'] as const;
export type Tolerance = (typeof TOLERANCES)[number];
/** How far off (ms) each gap between taps may be. Long gaps get a little more room (see judge). */
export const TOLERANCE_MS: Record<Tolerance, number> = { loose: 170, normal: 120, tight: 80 };
export const TOLERANCE_MULT: Record<Tolerance, number> = { loose: 0.8, normal: 1, tight: 1.3 };

export interface TapAlongSettings {
  startLength: number;
  tempo: Tempo;
  tolerance: Tolerance;
}

export const DEFAULT_SETTINGS: TapAlongSettings = { startLength: 4, tempo: 'medium', tolerance: 'normal' };

export function normalizeSettings(raw: unknown): TapAlongSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof TapAlongSettings, unknown>>;
  const len = Number(r.startLength);
  return {
    startLength: (START_LENGTHS as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.startLength,
    tempo: TEMPOS.find((t) => t === r.tempo) ?? DEFAULT_SETTINGS.tempo,
    tolerance: TOLERANCES.find((t) => t === r.tolerance) ?? DEFAULT_SETTINGS.tolerance,
  };
}

export function describeSettings(s: TapAlongSettings): string {
  return `from ${s.startLength} notes · ${BPM[s.tempo]} bpm · ±${TOLERANCE_MS[s.tolerance]} ms`;
}
