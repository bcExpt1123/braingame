export const PAD_COUNTS = [2, 3, 4] as const;
/** Notes in the first pattern; it grows after a perfect playback and shrinks after a poor one. */
export const START_LENGTHS = [3, 4, 5, 6] as const;
export const MIN_LENGTH = 3;
export const MAX_LENGTH = 12;

export const TEMPOS = ['slow', 'medium', 'fast'] as const;
export type Tempo = (typeof TEMPOS)[number];
export const BPM: Record<Tempo, number> = { slow: 80, medium: 100, fast: 120 };

export const TOLERANCES = ['loose', 'normal', 'tight'] as const;
export type Tolerance = (typeof TOLERANCES)[number];
/** How far off (ms) a tap may be and still count as a hit. */
export const TOLERANCE_MS: Record<Tolerance, number> = { loose: 160, normal: 110, tight: 70 };
export const TOLERANCE_MULT: Record<Tolerance, number> = { loose: 0.8, normal: 1, tight: 1.3 };

export const ROUNDS = 10;

export interface BeatKeeperSettings {
  pads: number;
  startLength: number;
  tempo: Tempo;
  tolerance: Tolerance;
}

export const DEFAULT_SETTINGS: BeatKeeperSettings = { pads: 3, startLength: 3, tempo: 'medium', tolerance: 'normal' };

function pick(list: readonly number[], raw: unknown, fallback: number): number {
  const n = Number(raw);
  return list.includes(n) ? n : fallback;
}

export function normalizeSettings(raw: unknown): BeatKeeperSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof BeatKeeperSettings, unknown>>;
  return {
    pads: pick(PAD_COUNTS, r.pads, DEFAULT_SETTINGS.pads),
    startLength: pick(START_LENGTHS, r.startLength, DEFAULT_SETTINGS.startLength),
    tempo: TEMPOS.find((t) => t === r.tempo) ?? DEFAULT_SETTINGS.tempo,
    tolerance: TOLERANCES.find((t) => t === r.tolerance) ?? DEFAULT_SETTINGS.tolerance,
  };
}

export function describeSettings(s: BeatKeeperSettings): string {
  return `${s.pads} pads · from ${s.startLength} notes · ${BPM[s.tempo]} bpm · ±${TOLERANCE_MS[s.tolerance]} ms`;
}
