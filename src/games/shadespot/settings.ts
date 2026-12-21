export const DIFF_TYPES = [
  { id: 'hue', label: 'Hue', hint: 'The odd tile is a slightly different hue' },
  { id: 'lightness', label: 'Lightness', hint: 'The odd tile is a little lighter or darker' },
  { id: 'saturation', label: 'Saturation', hint: 'The odd tile is a little more or less vivid' },
  { id: 'mixed', label: 'Mixed', hint: 'Each grid picks hue, lightness or saturation at random' },
] as const;
export type DiffTypeSetting = (typeof DIFF_TYPES)[number]['id'];
/** The kind of difference in one grid. */
export type DiffType = Exclude<DiffTypeSetting, 'mixed'>;
export const ALL_TYPES: DiffType[] = ['hue', 'lightness', 'saturation'];

export const DURATIONS = [30, 60, 90] as const;

export interface ShadeSpotSettings {
  type: DiffTypeSetting;
  durationSec: number;
  /** Color-vision friendly: only lightness differences, whatever `type` says. */
  lightnessOnly: boolean;
}

export const DEFAULT_SETTINGS: ShadeSpotSettings = { type: 'mixed', durationSec: 60, lightnessOnly: false };

export function normalizeSettings(raw: unknown): ShadeSpotSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<ShadeSpotSettings>;
  const d = Number(r.durationSec);
  return {
    type: DIFF_TYPES.some((t) => t.id === r.type) ? (r.type as DiffTypeSetting) : DEFAULT_SETTINGS.type,
    durationSec: (DURATIONS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.durationSec,
    lightnessOnly: r.lightnessOnly === true,
  };
}

/** The difference types a round can use. */
export function typesOf(s: ShadeSpotSettings): DiffType[] {
  if (s.lightnessOnly) return ['lightness'];
  return s.type === 'mixed' ? ALL_TYPES : [s.type];
}

/** The type setting in effect (lightness-only overrides the picker). */
export function effectiveType(s: ShadeSpotSettings): DiffTypeSetting {
  return s.lightnessOnly ? 'lightness' : s.type;
}

export function describeSettings(s: ShadeSpotSettings): string {
  return `${s.lightnessOnly ? 'lightness only (color-vision friendly)' : s.type} · ${s.durationSec} s`;
}
