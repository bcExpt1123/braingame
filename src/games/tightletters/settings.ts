export type SideMode = 'left' | 'right' | 'both';

/** Distance from the dot to the middle letter, as a share of the field's half width. */
export const DISTANCES: { value: number; label: string }[] = [
  { value: 0.3, label: 'Near' },
  { value: 0.45, label: 'Middle' },
  { value: 0.6, label: 'Far' },
];
/** Starting spacing: an index into the spacing steps. */
export const START_SPACINGS: { index: number; label: string }[] = [
  { index: 0, label: 'Wide' },
  { index: 2, label: 'Medium' },
  { index: 4, label: 'Tight' },
];
export const SIDE_MODES: { id: SideMode; label: string }[] = [
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'both', label: 'Both' },
];
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface TightLettersSettings {
  distance: number;
  startSpacing: number;
  side: SideMode;
  trials: number;
}

export const DEFAULT_SETTINGS: TightLettersSettings = { distance: 0.45, startSpacing: 0, side: 'both', trials: 30 };

export function normalizeSettings(raw: unknown): TightLettersSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = Number(r.distance);
  const sp = Number(r.startSpacing);
  const t = Number(r.trials);
  return {
    distance: DISTANCES.some((x) => x.value === d) ? d : DEFAULT_SETTINGS.distance,
    startSpacing: START_SPACINGS.some((x) => x.index === sp) ? sp : DEFAULT_SETTINGS.startSpacing,
    side: SIDE_MODES.some((x) => x.id === r.side) ? (r.side as SideMode) : DEFAULT_SETTINGS.side,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

export const distanceLabel = (v: number) => DISTANCES.find((x) => x.value === v)?.label ?? 'Middle';

export function describeSettings(s: TightLettersSettings): string {
  const sp = START_SPACINGS.find((x) => x.index === s.startSpacing)?.label.toLowerCase() ?? 'wide';
  return `${distanceLabel(s.distance).toLowerCase()} · ${sp} · ${SIDE_MODES.find((x) => x.id === s.side)?.label.toLowerCase()} · ${s.trials} trials`;
}
