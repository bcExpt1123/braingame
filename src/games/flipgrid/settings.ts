export const MIN_SIZE = 3;
export const MAX_SIZE = 7;

export const PATTERNS = [
  { id: 'plus', label: 'Plus', hint: 'A tap flips the tile and the 4 tiles beside it' },
  { id: 'square', label: 'Square', hint: 'A tap flips the tile and all 8 tiles around it' },
] as const;
export type FlipPattern = (typeof PATTERNS)[number]['id'];

/** Share of tiles pressed to scramble the board: more presses, longer solutions. */
export const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', scramble: 0.2 },
  { id: 'medium', label: 'Medium', scramble: 0.35 },
  { id: 'hard', label: 'Hard', scramble: 0.5 },
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number]['id'];

export interface FlipGridSettings {
  size: number;
  pattern: FlipPattern;
  difficulty: Difficulty;
}

export const DEFAULT_SETTINGS: FlipGridSettings = { size: 5, pattern: 'plus', difficulty: 'medium' };

export function normalizeSettings(raw: unknown): FlipGridSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<FlipGridSettings>;
  const size = Number(r.size);
  return {
    size: Number.isFinite(size) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size))) : DEFAULT_SETTINGS.size,
    pattern: PATTERNS.some((p) => p.id === r.pattern) ? (r.pattern as FlipPattern) : DEFAULT_SETTINGS.pattern,
    difficulty: DIFFICULTIES.some((d) => d.id === r.difficulty) ? (r.difficulty as Difficulty) : DEFAULT_SETTINGS.difficulty,
  };
}

export function difficultyOf(id: Difficulty) {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

export function describeSettings(s: FlipGridSettings): string {
  return `${s.size}×${s.size} · ${s.pattern} · ${s.difficulty}`;
}
