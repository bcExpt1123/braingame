import { WORD_LENGTHS } from './words';

/** same: say whether the two words were the same; which: pick the two words you saw from six. */
export type Question = 'same' | 'which';
export const QUESTIONS: { id: Question; label: string }[] = [
  { id: 'same', label: 'Same or different' },
  { id: 'which', label: 'Which words' },
];

export const FLASH_TIMES = [80, 120, 160, 200] as const;
export const TRIAL_COUNTS = [20, 30, 40] as const;

export interface WordSpanSettings {
  question: Question;
  /** Letters per word. */
  length: number;
  flashMs: number;
  trials: number;
}

export const DEFAULT_SETTINGS: WordSpanSettings = { question: 'same', length: 4, flashMs: 120, trials: 30 };

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): WordSpanSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    question: QUESTIONS.some((q) => q.id === r.question) ? (r.question as Question) : DEFAULT_SETTINGS.question,
    length: pickNum(r.length, WORD_LENGTHS, DEFAULT_SETTINGS.length),
    flashMs: pickNum(r.flashMs, FLASH_TIMES, DEFAULT_SETTINGS.flashMs),
    trials: pickNum(r.trials, TRIAL_COUNTS, DEFAULT_SETTINGS.trials),
  };
}

export const questionLabel = (q: Question) => QUESTIONS.find((x) => x.id === q)?.label ?? q;

export function describeSettings(s: WordSpanSettings): string {
  return `${questionLabel(s.question).toLowerCase()} · ${s.length}-letter words · ${s.flashMs} ms · ${s.trials} flashes`;
}
