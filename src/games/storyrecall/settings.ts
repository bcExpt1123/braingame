import { LENGTHS, type Length } from './stories';

export type AnswerMode = 'pick' | 'type';
export const DELAYS = [0, 30, 60] as const;
export const STORY_COUNTS = [1, 2, 3] as const;
export const LENGTH_LABELS: Record<Length, string> = { short: 'Short', medium: 'Medium', long: 'Long' };
/** Questions per story, by length. */
export const QUESTIONS_FOR: Record<Length, number> = { short: 4, medium: 6, long: 8 };

export interface StoryRecallSettings {
  length: Length;
  /** Seconds of easy sums between reading and the questions. */
  delayS: number;
  answer: AnswerMode;
  stories: number;
}

export const DEFAULT_SETTINGS: StoryRecallSettings = { length: 'medium', delayS: 30, answer: 'pick', stories: 2 };

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): StoryRecallSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    length: LENGTHS.includes(r.length as Length) ? (r.length as Length) : DEFAULT_SETTINGS.length,
    delayS: pickNum(r.delayS, DELAYS, DEFAULT_SETTINGS.delayS),
    answer: r.answer === 'pick' || r.answer === 'type' ? r.answer : DEFAULT_SETTINGS.answer,
    stories: pickNum(r.stories, STORY_COUNTS, DEFAULT_SETTINGS.stories),
  };
}

export const delayLabel = (s: number) => (s ? `${s} s delay` : 'no delay');

export function describeSettings(s: StoryRecallSettings): string {
  return `${s.stories} ${s.length} ${s.stories === 1 ? 'story' : 'stories'} · ${delayLabel(s.delayS)} · ${s.answer === 'pick' ? 'pick' : 'type'}`;
}
