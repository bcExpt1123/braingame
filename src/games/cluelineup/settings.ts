export const ITEM_COUNTS = [3, 4, 5, 6, 7] as const;
export type ClueSet = 'basic' | 'all';
export const CLUE_SETS: { id: ClueSet; label: string; hint: string }[] = [
  { id: 'basic', label: 'Basic', hint: 'left of, at an end, not at an end, position' },
  { id: 'all', label: 'All', hint: 'adds next to, not next to, right before, between' },
];
export const PUZZLE_COUNTS = [3, 5, 8] as const;

export interface ClueLineupSettings {
  items: number;
  clues: ClueSet;
  puzzles: number;
}

export const DEFAULT_SETTINGS: ClueLineupSettings = { items: 5, clues: 'all', puzzles: 5 };

export function normalizeSettings(raw: unknown): ClueLineupSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const items = Number(r.items);
  const puzzles = Number(r.puzzles);
  return {
    items: (ITEM_COUNTS as readonly number[]).includes(items) ? items : DEFAULT_SETTINGS.items,
    clues: CLUE_SETS.some((c) => c.id === r.clues) ? (r.clues as ClueSet) : DEFAULT_SETTINGS.clues,
    puzzles: (PUZZLE_COUNTS as readonly number[]).includes(puzzles) ? puzzles : DEFAULT_SETTINGS.puzzles,
  };
}

export function describeSettings(s: ClueLineupSettings): string {
  return `${s.items} items · ${s.clues} clues · ${s.puzzles} puzzles`;
}
