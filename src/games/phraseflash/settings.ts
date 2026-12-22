import { MAX_WORDS } from './phrases';

/** pick: choose the phrase from four; type: type what you saw. */
export type AnswerMode = 'pick' | 'type';
export const ANSWER_MODES: { id: AnswerMode; label: string }[] = [
  { id: 'pick', label: 'Pick from 4' },
  { id: 'type', label: 'Type it' },
];

export const START_LENGTHS = [1, 2, 3, 4, 5, 6] as const;
/** 0 = adaptive (starts at ADAPTIVE_START_MS); otherwise a fixed flash time in ms. */
export const FLASH_OPTIONS = [0, 100, 200, 300, 500, 750, 1000] as const;
export const TRIAL_COUNTS = [20, 30, 40] as const;

export const ADAPTIVE_START_MS = 500;
export const MIN_FLASH_MS = 50;
export const MAX_FLASH_MS = 1000;

export interface PhraseFlashSettings {
  answer: AnswerMode;
  /** Words in the first phrase. */
  startLength: number;
  /** 0 = adaptive. */
  flashMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: PhraseFlashSettings = {
  answer: 'pick',
  startLength: 2,
  flashMs: 0,
  trials: 20,
};

export function normalizeSettings(raw: unknown): PhraseFlashSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const len = Number(r.startLength);
  const flash = Number(r.flashMs);
  const trials = Number(r.trials);
  return {
    answer: ANSWER_MODES.some((m) => m.id === r.answer) ? (r.answer as AnswerMode) : DEFAULT_SETTINGS.answer,
    startLength: (START_LENGTHS as readonly number[]).includes(len) && len <= MAX_WORDS ? len : DEFAULT_SETTINGS.startLength,
    flashMs: r.flashMs !== undefined && (FLASH_OPTIONS as readonly number[]).includes(flash) ? flash : DEFAULT_SETTINGS.flashMs,
    trials: (TRIAL_COUNTS as readonly number[]).includes(trials) ? trials : DEFAULT_SETTINGS.trials,
  };
}

export const flashLabel = (ms: number) => (ms === 0 ? 'Adaptive' : `${ms} ms`);

export function describeSettings(s: PhraseFlashSettings): string {
  return `${s.answer === 'pick' ? 'pick' : 'type'} · from ${s.startLength} word${s.startLength === 1 ? '' : 's'} · ${s.flashMs === 0 ? 'adaptive flash' : `${s.flashMs} ms`} · ${s.trials} trials`;
}
