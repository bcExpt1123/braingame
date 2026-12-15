/** The arena is a fixed 400 × 300 space, scaled to fit the screen. */
export const ARENA_W = 400;
export const ARENA_H = 300;

export const SIZES = [
  { id: 'large', label: 'Large', radius: 34 },
  { id: 'medium', label: 'Medium', radius: 26 },
  { id: 'small', label: 'Small', radius: 18 },
] as const;
export type SizeId = (typeof SIZES)[number]['id'];

export const DURATIONS = [30, 60] as const;

export interface TargetTapSettings {
  size: SizeId;
  decoys: boolean;
  /** Round length, seconds. */
  durationSec: number;
}

export const DEFAULT_SETTINGS: TargetTapSettings = {
  size: 'large',
  decoys: false,
  durationSec: 30,
};

export function normalizeSettings(raw: unknown): TargetTapSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<TargetTapSettings>;
  const d = Number(r.durationSec);
  return {
    size: SIZES.some((s) => s.id === r.size) ? (r.size as SizeId) : DEFAULT_SETTINGS.size,
    decoys: typeof r.decoys === 'boolean' ? r.decoys : DEFAULT_SETTINGS.decoys,
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
  };
}

export function sizeOf(id: SizeId) {
  return SIZES.find((s) => s.id === id) ?? SIZES[0];
}

export function describeSettings(s: TargetTapSettings): string {
  return `${sizeOf(s.size).label.toLowerCase()} · ${s.decoys ? 'decoys · ' : ''}${s.durationSec} s`;
}
