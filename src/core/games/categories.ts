export const CATEGORIES = {
  memory: { label: 'Memory', icon: '🧠' },
  attention: { label: 'Attention', icon: '🎯' },
  logic: { label: 'Logic', icon: '🧩' },
  math: { label: 'Math', icon: '➗' },
  language: { label: 'Language', icon: '🔤' },
  speed: { label: 'Speed', icon: '⚡' },
  spatial: { label: 'Spatial', icon: '📐' },
} as const;

export type GameCategory = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as GameCategory[];

export function isCategory(value: unknown): value is GameCategory {
  return typeof value === 'string' && value in CATEGORIES;
}
