/** Flash times the staircase steps through, ms, longest first. */
export const LEVELS = [500, 400, 320, 250, 200, 160, 130, 100, 80, 65, 50, 40, 32] as const;
/** Where the staircase can start. */
export const START_TIMES = [400, 250, 160, 100] as const;
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface CenterEdgeSettings {
  startMs: number;
  distractors: boolean;
  trials: number;
}

export const DEFAULT_SETTINGS: CenterEdgeSettings = { startMs: 250, distractors: true, trials: 30 };

export function normalizeSettings(raw: unknown): CenterEdgeSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CenterEdgeSettings, unknown>>;
  const start = Number(r.startMs);
  const trials = Number(r.trials);
  return {
    startMs: (START_TIMES as readonly number[]).includes(start) ? start : DEFAULT_SETTINGS.startMs,
    distractors: typeof r.distractors === 'boolean' ? r.distractors : DEFAULT_SETTINGS.distractors,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: CenterEdgeSettings): string {
  return `from ${s.startMs} ms · ${s.distractors ? 'distractors' : 'no distractors'} · ${s.trials} trials`;
}
