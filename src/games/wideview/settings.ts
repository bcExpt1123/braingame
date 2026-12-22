export const MODES = ['adaptive', 'fixed'] as const;
export type FlashMode = (typeof MODES)[number];
/** Flash time: where the adaptive mode starts, or the fixed time. */
export const FLASH_TIMES = [400, 250, 150, 80] as const;
export const TRIAL_COUNTS = [20, 30, 40] as const;
/** Adaptive limits, ms. */
export const MIN_FLASH_MS = 20;
export const MAX_FLASH_MS = 800;

export interface WideViewSettings {
  mode: FlashMode;
  flashMs: number;
  distractors: boolean;
  trials: number;
}

export const DEFAULT_SETTINGS: WideViewSettings = { mode: 'adaptive', flashMs: 250, distractors: false, trials: 20 };

export function normalizeSettings(raw: unknown): WideViewSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof WideViewSettings, unknown>>;
  const flash = Number(r.flashMs);
  const trials = Number(r.trials);
  return {
    mode: MODES.find((m) => m === r.mode) ?? DEFAULT_SETTINGS.mode,
    flashMs: (FLASH_TIMES as readonly number[]).includes(flash) ? flash : DEFAULT_SETTINGS.flashMs,
    distractors: typeof r.distractors === 'boolean' ? r.distractors : DEFAULT_SETTINGS.distractors,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export function describeSettings(s: WideViewSettings): string {
  return `${s.mode === 'adaptive' ? `adaptive from ${s.flashMs}` : `fixed ${s.flashMs}`} ms · ${s.distractors ? 'distractors' : 'no distractors'} · ${s.trials} trials`;
}
