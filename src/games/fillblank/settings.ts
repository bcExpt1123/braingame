export const LEVELS = [
  { id: 'easy', label: 'Easy', hint: 'Everyday things' },
  { id: 'medium', label: 'Medium', hint: 'The rest of the sentence tells you why' },
  { id: 'hard', label: 'Hard', hint: 'Less common words and near-misses' },
  { id: 'mixed', label: 'Mixed', hint: 'All three levels in turn' },
] as const;
export type LevelSetting = (typeof LEVELS)[number]['id'];

export const QUESTION_COUNTS = [10, 15, 20] as const;
/** Seconds per question. */
export const QUESTION_TIMES = [8, 12, 20] as const;

export interface FillBlankSettings {
  level: LevelSetting;
  questions: number;
  questionSec: number;
}

export const DEFAULT_SETTINGS: FillBlankSettings = { level: 'medium', questions: 15, questionSec: 12 };

export function normalizeSettings(raw: unknown): FillBlankSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FillBlankSettings>;
  const q = Number(r.questions);
  const t = Number(r.questionSec);
  return {
    level: LEVELS.some((l) => l.id === r.level) ? (r.level as LevelSetting) : DEFAULT_SETTINGS.level,
    questions: (QUESTION_COUNTS as readonly number[]).includes(q) ? q : DEFAULT_SETTINGS.questions,
    questionSec: (QUESTION_TIMES as readonly number[]).includes(t) ? t : DEFAULT_SETTINGS.questionSec,
  };
}

export function describeSettings(s: FillBlankSettings): string {
  return `${s.level} · ${s.questions} questions · ${s.questionSec} s`;
}
