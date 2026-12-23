import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { gridFor, key, makeBoard, summarize, twinOf } from './engine';
import { COUNTS, describeSettings, FEATURE_COUNTS, normalizeSettings } from './settings';

describe('makeBoard', () => {
  it('has exactly one unique object, every other one with exactly one twin', () => {
    for (const count of COUNTS)
      for (const features of FEATURE_COUNTS) {
        const rng = seededRng(count * 10 + features);
        for (let k = 0; k < 20; k++) {
          const b = makeBoard({ count, features }, rng);
          expect(b.objects).toHaveLength(count);
          const tally = new Map<string, number>();
          for (const o of b.objects) tally.set(key(o), (tally.get(key(o)) ?? 0) + 1);
          expect([...tally.values()].filter((v) => v === 1)).toHaveLength(1);
          expect([...tally.values()].every((v) => v === 1 || v === 2)).toBe(true);
          expect(tally.get(key(b.objects[b.odd]))).toBe(1);
          expect(twinOf(b, b.odd)).toBe(-1);
          const other = b.odd === 0 ? 1 : 0;
          expect(key(b.objects[twinOf(b, other)])).toBe(key(b.objects[other]));
          // Unused features stay fixed, and the odd object shares each feature value with another object.
          for (let f = 0; f < 4; f++) {
            if (f >= features) expect(b.objects.every((o) => o[f] === 0)).toBe(true);
            else expect(b.objects.some((o, i) => i !== b.odd && o[f] === b.objects[b.odd][f])).toBe(true);
          }
          const { cols, rows } = gridFor(count);
          expect(new Set(b.cells).size).toBe(count);
          expect(b.cells.every((c) => c >= 0 && c < cols * rows)).toBe(true);
        }
      }
  });
});

describe('summarize', () => {
  it('totals boards', () => {
    expect(
      summarize([
        { n: 1, found: true, wrongTaps: 0, ms: 3000 },
        { n: 2, found: false, wrongTaps: 2, ms: null },
        { n: 3, found: true, wrongTaps: 1, ms: 5000 },
      ]),
    ).toEqual({ boards: 3, found: 2, wrongTaps: 3, medianMs: 4000 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ count: 8, features: '4', rounds: 16, secondsPerBoard: 5 })).toEqual({ count: 11, features: 4, rounds: 16, secondsPerBoard: 20 });
    expect(describeSettings(normalizeSettings(null))).toBe('11 objects · 3 features · 12 boards · 20 s');
  });
});
