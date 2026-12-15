export const MODES = [
  { id: 'toward', label: 'Toward', hint: 'The arrow appears on the same side as the flash' },
  { id: 'away', label: 'Away', hint: 'The arrow appears on the side opposite the flash' },
  { id: 'mixed', label: 'Mixed', hint: 'Half toward, half away; the rule is shown before each trial' },
] as const;
export type Mode = (typeof MODES)[number]['id'];
/** The rule of one trial. */
export type Rule = 'toward' | 'away';

/** Starting arrow display time, ms. */
export const START_DISPLAY_MS = [500, 300, 150] as const;
export const TRIAL_COUNTS = [20, 40, 60] as const;

export interface LookAwaySettings {
  mode: Mode;
  startDisplayMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: LookAwaySettings = {
  mode: 'away',
  startDisplayMs: 300,
  trials: 20,
};

export function normalizeSettings(raw: unknown): LookAwaySettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LookAwaySettings>;
  const d = Number(r.startDisplayMs);
  const t = Number(r.trials);
  return {
    mode: MODES.some((m) => m.id === r.mode) ? (r.mode as Mode) : DEFAULT_SETTINGS.mode,
    startDisplayMs: (START_DISPLAY_MS as readonly number[]).includes(d) ? d : DEFAULT_SETTINGS.startDisplayMs,
    trials: (TRIAL_COUNTS as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.trials,
  };
}

/** The rules a mode uses. */
export function rulesOf(mode: Mode): Rule[] {
  return mode === 'mixed' ? ['toward', 'away'] : [mode];
}

export function describeSettings(s: LookAwaySettings): string {
  return `${s.mode} · from ${s.startDisplayMs} ms · ${s.trials} trials`;
}
