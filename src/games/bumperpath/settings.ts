export const SIZES = [4, 5, 6, 7] as const;
export const BUMPER_COUNTS = [3, 5, 7, 9] as const;
/** How long the bumpers show before they are hidden, ms. */
export const PREVIEWS = [
  { ms: 2000, label: '2 s' },
  { ms: 4000, label: '4 s' },
  { ms: 6000, label: '6 s' },
] as const;
export const ROUND_COUNTS = [8, 12, 16] as const;

export interface BumperPathSettings {
  size: number;
  bumpers: number;
  previewMs: number;
  rounds: number;
}

export const DEFAULT_SETTINGS: BumperPathSettings = { size: 5, bumpers: 5, previewMs: 4000, rounds: 12 };

export function normalizeSettings(raw: unknown): BumperPathSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (v: unknown, list: readonly number[], d: number) => (list.includes(Number(v)) ? Number(v) : d);
  return {
    size: pick(r.size, SIZES, DEFAULT_SETTINGS.size),
    bumpers: pick(r.bumpers, BUMPER_COUNTS, DEFAULT_SETTINGS.bumpers),
    previewMs: pick(r.previewMs, PREVIEWS.map((p) => p.ms), DEFAULT_SETTINGS.previewMs),
    rounds: pick(r.rounds, ROUND_COUNTS, DEFAULT_SETTINGS.rounds),
  };
}

export const previewLabel = (ms: number) => PREVIEWS.find((p) => p.ms === ms)?.label ?? `${ms / 1000} s`;

export function describeSettings(s: BumperPathSettings): string {
  return `${s.size}×${s.size} · ${s.bumpers} bumpers · ${previewLabel(s.previewMs)} look · ${s.rounds} rounds`;
}
