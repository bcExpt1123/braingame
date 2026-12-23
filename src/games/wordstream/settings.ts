import { DIFFICULTIES, type Difficulty } from './passages';

/** Speed steps in words per minute; the adaptive speed moves one step at a time. */
export const SPEED_STEPS = [100, 125, 150, 175, 200, 225, 250, 275, 300, 350, 400, 450, 500, 550, 600, 700, 800, 900, 1000] as const;
export const START_SPEEDS = [150, 200, 250, 300, 400, 500, 600] as const;
export const CHUNKS = [1, 2, 3] as const;
export const PASSAGE_COUNTS = [3, 4, 5] as const;
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export interface WordStreamSettings {
  /** Words per minute of the first passage. */
  startWpm: number;
  /** Words shown at a time. */
  chunk: number;
  passages: number;
  difficulty: Difficulty;
  /** Speed goes up a step after a perfect passage and down a step after one with more than one wrong. */
  adaptive: boolean;
}

export const DEFAULT_SETTINGS: WordStreamSettings = {
  startWpm: 250,
  chunk: 1,
  passages: 3,
  difficulty: 'easy',
  adaptive: true,
};

const pickNum = (v: unknown, allowed: readonly number[], fallback: number) => {
  const n = Number(v);
  return allowed.includes(n) ? n : fallback;
};

export function normalizeSettings(raw: unknown): WordStreamSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    startWpm: pickNum(r.startWpm, START_SPEEDS, DEFAULT_SETTINGS.startWpm),
    chunk: pickNum(r.chunk, CHUNKS, DEFAULT_SETTINGS.chunk),
    passages: pickNum(r.passages, PASSAGE_COUNTS, DEFAULT_SETTINGS.passages),
    difficulty: DIFFICULTIES.includes(r.difficulty as Difficulty) ? (r.difficulty as Difficulty) : DEFAULT_SETTINGS.difficulty,
    adaptive: typeof r.adaptive === 'boolean' ? r.adaptive : DEFAULT_SETTINGS.adaptive,
  };
}

export const chunkLabel = (n: number) => (n === 1 ? '1 word' : `${n} words`);

export function describeSettings(s: WordStreamSettings): string {
  return `${s.startWpm} wpm${s.adaptive ? ' adaptive' : ''} · ${chunkLabel(s.chunk)} at a time · ${s.passages} ${s.difficulty} passages`;
}
