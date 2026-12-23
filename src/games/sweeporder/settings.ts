export const LENGTHS = [2, 3, 4, 5, 6, 7, 8] as const;
export const SPEEDS = [
  { id: 'slow', label: 'Slow', showMs: 1200, gapMs: 400 },
  { id: 'normal', label: 'Normal', showMs: 800, gapMs: 300 },
  { id: 'fast', label: 'Fast', showMs: 500, gapMs: 200 },
] as const;
export type SpeedId = (typeof SPEEDS)[number]['id'];
export const ROUND_COUNTS = [6, 10, 14] as const;

export interface SweepOrderSettings {
  /** Sequence length, or the starting length when adaptive. */
  length: number;
  speed: SpeedId;
  adaptive: boolean;
  rounds: number;
}

export const DEFAULT_SETTINGS: SweepOrderSettings = { length: 4, speed: 'normal', adaptive: true, rounds: 10 };

export function normalizeSettings(raw: unknown): SweepOrderSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof SweepOrderSettings, unknown>>;
  const len = Number(r.length);
  const rounds = Number(r.rounds);
  return {
    length: (LENGTHS as readonly number[]).includes(len) ? len : DEFAULT_SETTINGS.length,
    speed: SPEEDS.some((s) => s.id === r.speed) ? (r.speed as SpeedId) : DEFAULT_SETTINGS.speed,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
    rounds: (ROUND_COUNTS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SETTINGS.rounds,
  };
}

export const speedOf = (id: SpeedId) => SPEEDS.find((s) => s.id === id) ?? SPEEDS[1];

export function describeSettings(s: SweepOrderSettings): string {
  return `${s.adaptive ? `from ${s.length}` : `${s.length}`} patterns · ${speedOf(s.speed).label.toLowerCase()} · ${s.rounds} rounds`;
}
