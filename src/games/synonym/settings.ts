export const QUESTION_COUNTS = [10, 15, 20] as const;
export const OPTION_COUNTS = [3, 4, 5] as const;
/** Seconds per question. */
export const QUESTION_TIMES = [6, 10, 15] as const;

export interface SynonymSettings {
  questions: number;
  options: number;
  questionSec: number;
}

export const DEFAULT_SETTINGS: SynonymSettings = { questions: 15, options: 4, questionSec: 10 };

const pick = (list: readonly number[], v: unknown, fallback: number) => (list.includes(Number(v)) ? Number(v) : fallback);

export function normalizeSettings(raw: unknown): SynonymSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SynonymSettings>;
  return {
    questions: pick(QUESTION_COUNTS, r.questions, DEFAULT_SETTINGS.questions),
    options: pick(OPTION_COUNTS, r.options, DEFAULT_SETTINGS.options),
    questionSec: pick(QUESTION_TIMES, r.questionSec, DEFAULT_SETTINGS.questionSec),
  };
}

export function describeSettings(s: SynonymSettings): string {
  return `${s.questions} words · ${s.options} options · ${s.questionSec} s`;
}
