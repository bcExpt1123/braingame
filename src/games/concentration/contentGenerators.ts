import { pickUnique, type Rng } from '../../core/utils/random';
import { letterLabel } from '../../core/utils/labels';
import type { ContentType } from './settings';

export { letterLabel };

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Text-style symbols that render in common system fonts. 60 entries (enough for 10×10 = 50 pairs).
export const SYMBOLS = [
  '★', '☆', '♠', '♣', '♥', '♦', '♪', '♫', '☀', '☁',
  '☂', '☃', '☎', '☯', '☮', '✈', '✉', '✎', '✂', '✓',
  '✗', '✿', '❀', '❄', '❖', '♞', '♜', '♛', '♚', '♝',
  '♟', '⚓', '⚑', '⚙', '⚛', '☘', '⌘', '⌛', '∞', 'Ω',
  '§', '¶', '©', '®', '♀', '♂', '☻', '✦', '✪', '✱',
  '❂', '❉', '▲', '●', '■', '◆', '◐', '☾', '✚', '♻',
];

function range(n: number, map: (i: number) => string): string[] {
  return Array.from({ length: n }, (_, i) => map(i));
}

/** Returns `pairs` distinct values of the given type, randomly chosen. */
export function generateValues(type: ContentType, pairs: number, rng: Rng = Math.random): string[] {
  switch (type) {
    case 'number': {
      const max = Math.max(99, pairs * 2);
      return pickUnique(range(max, (i) => String(i + 1)), pairs, rng);
    }
    case 'letter':
      return pickUnique(range(Math.max(26, pairs), letterLabel), pairs, rng);
    case 'letter-number': {
      const pool: string[] = [];
      for (const l of LETTERS) for (let d = 1; d <= 9; d++) pool.push(`${l}${d}`);
      return pickUnique(pool, pairs, rng);
    }
    case 'symbol':
      return pickUnique(SYMBOLS, pairs, rng);
  }
}
