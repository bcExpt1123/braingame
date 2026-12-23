export type AnswerMode = 'pick' | 'type';
export type Direction = 'forward' | 'both';

export const PAIR_COUNTS = [4, 6, 8, 10, 12, 16] as const;
export const STUDY_TIMES = [2, 3, 5] as const;

export interface WordPairsSettings {
  pairs: number;
  /** Seconds each pair is shown while studying. */
  studyS: number;
  answer: AnswerMode;
  /** forward: given the first word, find the second; both: also the other way round. */
  direction: Direction;
}

export const DEFAULT_SETTINGS: WordPairsSettings = { pairs: 8, studyS: 3, answer: 'pick', direction: 'forward' };

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): WordPairsSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    pairs: pickNum(r.pairs, PAIR_COUNTS, DEFAULT_SETTINGS.pairs),
    studyS: pickNum(r.studyS, STUDY_TIMES, DEFAULT_SETTINGS.studyS),
    answer: r.answer === 'pick' || r.answer === 'type' ? r.answer : DEFAULT_SETTINGS.answer,
    direction: r.direction === 'forward' || r.direction === 'both' ? r.direction : DEFAULT_SETTINGS.direction,
  };
}

export function describeSettings(s: WordPairsSettings): string {
  return `${s.pairs} pairs · ${s.studyS} s each · ${s.answer === 'pick' ? 'pick' : 'type'} · ${s.direction === 'both' ? 'both ways' : 'forward'}`;
}
