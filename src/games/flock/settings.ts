export const TRIAL_COUNTS = [20, 40, 60] as const;

/** Share of trials where the outer arrows point another way than the middle one, in percent. */
export const INCONGRUENT_SHARES = [30, 50, 70] as const;
export type IncongruentShare = (typeof INCONGRUENT_SHARES)[number];

export const MOTIONS = [
  { id: 'still', label: 'Still', hint: 'The arrows stay in place' },
  { id: 'moving', label: 'Moving', hint: 'The whole group drifts across the screen while you answer, in any direction' },
] as const;
export type Motion = (typeof MOTIONS)[number]['id'];

export const DIRECTION_SETS = [
  { id: 2, label: '← →', hint: 'Left or right' },
  { id: 4, label: '← → ↑ ↓', hint: 'Left, right, up or down' },
] as const;
export type DirectionCount = (typeof DIRECTION_SETS)[number]['id'];

/** Time to answer before a trial counts as missed. */
export const RESPONSE_MS = 2500;
/** Blank gap before each trial, chosen at random in this range so the next one can't be timed. */
export const GAP_MIN_MS = 400;
export const GAP_MAX_MS = 800;

export interface FlockSettings {
  trials: number;
  incongruentPct: IncongruentShare;
  motion: Motion;
  directions: DirectionCount;
}

export const DEFAULT_SETTINGS: FlockSettings = {
  trials: 40,
  incongruentPct: 50,
  motion: 'still',
  directions: 2,
};

export function normalizeSettings(raw: unknown): FlockSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FlockSettings>;
  const trials = Number(r.trials);
  const pct = Number(r.incongruentPct);
  const dirs = Number(r.directions);
  return {
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
    incongruentPct: (INCONGRUENT_SHARES as readonly number[]).includes(pct) ? (pct as IncongruentShare) : DEFAULT_SETTINGS.incongruentPct,
    motion: MOTIONS.some((m) => m.id === r.motion) ? (r.motion as Motion) : DEFAULT_SETTINGS.motion,
    directions: DIRECTION_SETS.some((d) => d.id === dirs) ? (dirs as DirectionCount) : DEFAULT_SETTINGS.directions,
  };
}

export function describeSettings(s: FlockSettings): string {
  return `${s.trials} trials · ${s.incongruentPct}% mixed · ${s.motion} · ${s.directions} directions`;
}
