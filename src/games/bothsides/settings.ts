export type Feature = 'shape' | 'color' | 'both';
export type Direction = 'lr' | 'tb' | 'mixed';

export const FEATURES: { id: Feature; label: string }[] = [
  { id: 'shape', label: 'Shape' },
  { id: 'color', label: 'Color' },
  { id: 'both', label: 'Both' },
];
export const DIRECTIONS: { id: Direction; label: string }[] = [
  { id: 'lr', label: 'Left – right' },
  { id: 'tb', label: 'Top – bottom' },
  { id: 'mixed', label: 'Mixed' },
];
export const CHANGE_SPEEDS: { ms: number; label: string }[] = [
  { ms: 1000, label: 'Slow' },
  { ms: 750, label: 'Medium' },
  { ms: 520, label: 'Fast' },
];
/** Starting gap: an index into the gap steps. */
export const START_GAPS: { level: number; label: string }[] = [
  { level: 0, label: 'Narrow' },
  { level: 2, label: 'Medium' },
  { level: 4, label: 'Wide' },
];
export const ROUND_SECONDS = [45, 60, 90] as const;

export interface BothSidesSettings {
  startLevel: number;
  changeMs: number;
  feature: Feature;
  direction: Direction;
  roundS: number;
}

export const DEFAULT_SETTINGS: BothSidesSettings = { startLevel: 0, changeMs: 750, feature: 'shape', direction: 'lr', roundS: 60 };

export function normalizeSettings(raw: unknown): BothSidesSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const lv = Number(r.startLevel);
  const ms = Number(r.changeMs);
  const s = Number(r.roundS);
  return {
    startLevel: START_GAPS.some((g) => g.level === lv) ? lv : DEFAULT_SETTINGS.startLevel,
    changeMs: CHANGE_SPEEDS.some((c) => c.ms === ms) ? ms : DEFAULT_SETTINGS.changeMs,
    feature: FEATURES.some((f) => f.id === r.feature) ? (r.feature as Feature) : DEFAULT_SETTINGS.feature,
    direction: DIRECTIONS.some((d) => d.id === r.direction) ? (r.direction as Direction) : DEFAULT_SETTINGS.direction,
    roundS: (ROUND_SECONDS as readonly number[]).includes(s) ? s : DEFAULT_SETTINGS.roundS,
  };
}

export const speedLabel = (ms: number) => CHANGE_SPEEDS.find((c) => c.ms === ms)?.label ?? `${ms} ms`;

export function describeSettings(s: BothSidesSettings): string {
  const dir = DIRECTIONS.find((d) => d.id === s.direction)?.label.toLowerCase() ?? s.direction;
  return `${FEATURES.find((f) => f.id === s.feature)?.label.toLowerCase()} · ${speedLabel(s.changeMs).toLowerCase()} · ${dir} · ${s.roundS} s`;
}
