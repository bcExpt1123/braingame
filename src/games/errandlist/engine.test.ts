import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { itemName, makeErrands, makeShelf, readMs, rightSteps, sentence, summarize } from './engine';
import { describeSettings, LENGTHS, normalizeSettings, SHELF_SIZES } from './settings';

describe('shelf and errands', () => {
  it('builds confusable shelves of distinct items', () => {
    const rng = seededRng(4);
    for (const size of SHELF_SIZES)
      for (let k = 0; k < 40; k++) {
        const shelf = makeShelf(size, rng);
        expect(shelf).toHaveLength(size);
        expect(new Set(shelf.map(itemName)).size).toBe(size);
        // Every item shares its color or its object with some other item.
        for (const it of shelf) expect(shelf.some((o) => o !== it && (o.color === it.color || o.object === it.object))).toBe(true);
        for (const len of LENGTHS.filter((l) => l <= size)) {
          const e = makeErrands(shelf, len, rng);
          expect(e).toHaveLength(len);
          expect(new Set(e).size).toBe(len);
        }
      }
  });
  it('says the errands in order', () => {
    const shelf = [
      { color: 0, object: 0 },
      { color: 1, object: 1 },
      { color: 2, object: 2 },
    ];
    const s = sentence(shelf, [0, 1, 2], seededRng(1));
    expect(s).toMatch(/^(Pick up|Get|Grab|Fetch) the red cup, then the blue box, and last the green ball\.$/);
    expect(sentence(shelf, [2, 0], seededRng(1))).toMatch(/the green ball, and last the red cup\.$/);
  });
});

describe('answers', () => {
  it('checks step by step', () => {
    expect(rightSteps([3, 1, 4], [3, 1, 4])).toBe(3);
    expect(rightSteps([3, 1, 4], [1, 3, 4])).toBe(1);
    expect(readMs(3)).toBe(4200);
    expect(summarize([{ round: 1, length: 3, right: 3 }, { round: 2, length: 3, right: 1 }])).toEqual({ rounds: 2, steps: 6, right: 4, accuracy: 67, perfect: 1 });
    expect(describeSettings(normalizeSettings({ mode: 'text', shelf: 12 }))).toBe('3 errands · 12 on the shelf · text');
    expect(normalizeSettings({ length: 8, shelf: 6 }).shelf).toBe(9);
  });
});
