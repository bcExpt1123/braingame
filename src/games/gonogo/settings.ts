export const TRIAL_COUNTS = [20, 40, 60] as const;

/** Share of trials that are "go", in percent. More go trials build a stronger habit to tap, so holding back gets harder. */
export const GO_SHARES = [70, 80] as const;
export type GoShare = (typeof GO_SHARES)[number];

export const STIMULUS_SETS = [
  { id: 'colors', label: 'Colors', hint: 'Tap the green circle, hold back on the red one' },
  { id: 'shapes', label: 'Shapes', hint: 'Tap the star, hold back on every other shape (all the same color)' },
] as const;
export type StimulusSet = (typeof STIMULUS_SETS)[number]['id'];

/** How long each item stays up and can be tapped. */
export const WINDOWS = [
  { id: 'slow', label: 'Slow', windowMs: 1000 },
  { id: 'normal', label: 'Normal', windowMs: 800 },
  { id: 'fast', label: 'Fast', windowMs: 600 },
] as const;
export type WindowId = (typeof WINDOWS)[number]['id'];

/** Blank gap before each item, chosen at random in this range so the next item can't be timed. */
export const GAP_MIN_MS = 500;
export const GAP_MAX_MS = 1100;

export interface GoNoGoSettings {
  trials: number;
  goPct: GoShare;
  set: StimulusSet;
  speed: WindowId;
}

export const DEFAULT_SETTINGS: GoNoGoSettings = {
  trials: 40,
  goPct: 70,
  set: 'colors',
  speed: 'normal',
};

export function normalizeSettings(raw: unknown): GoNoGoSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<GoNoGoSettings>;
  const trials = Number(r.trials);
  const pct = Number(r.goPct);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    goPct: (GO_SHARES as readonly number[]).includes(pct) ? (pct as GoShare) : DEFAULT_SETTINGS.goPct,
    set: STIMULUS_SETS.some((s) => s.id === r.set) ? (r.set as StimulusSet) : DEFAULT_SETTINGS.set,
    speed: WINDOWS.some((w) => w.id === r.speed) ? (r.speed as WindowId) : DEFAULT_SETTINGS.speed,
  };
}

export function windowOf(id: WindowId) {
  return WINDOWS.find((w) => w.id === id) ?? WINDOWS[1];
}

export function describeSettings(s: GoNoGoSettings): string {
  return `${s.trials} trials · ${s.goPct}% go · ${s.set} · ${windowOf(s.speed).label.toLowerCase()}`;
}
