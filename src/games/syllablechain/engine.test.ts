import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { makeSeries, nextLength, rightCount, summarize, SYLLABLES } from './engine';
import { describeSettings, MAX_LENGTH, normalizeSettings, SETS } from './settings';

describe('syllable sets', () => {
  it('has distinct cards and spoken forms in every set', () => {
    for (const s of SETS) {
      const pool = SYLLABLES[s.id];
      expect(pool.length).toBeGreaterThanOrEqual(6);
      expect(new Set(pool.map((p) => p.text)).size).toBe(pool.length);
      expect(new Set(pool.map((p) => p.say)).size).toBe(pool.length);
    }
  });
});

describe('makeSeries', () => {
  it('never repeats back to back and caps repeats', () => {
    const rng = seededRng(2);
    for (const pool of [6, 8])
      for (let len = 2; len <= MAX_LENGTH; len++)
        for (let k = 0; k < 30; k++) {
          const s = makeSeries(len, pool, rng);
          expect(s).toHaveLength(len);
          for (let i = 1; i < len; i++) expect(s[i]).not.toBe(s[i - 1]);
          const cap = len > 8 ? 3 : 2;
          for (let v = 0; v < pool; v++) expect(s.filter((x) => x === v).length).toBeLessThanOrEqual(cap);
        }
  });
});

describe('answers', () => {
  it('compares place by place and grows after a full series', () => {
    expect(rightCount([1, 2, 3], [1, 2, 3])).toBe(3);
    expect(rightCount([1, 2, 3], [2, 1, 3])).toBe(1);
    expect(nextLength(3, 3)).toBe(4);
    expect(nextLength(3, 2)).toBe(3);
    expect(nextLength(MAX_LENGTH, MAX_LENGTH)).toBe(MAX_LENGTH);
  });
  it('summarizes', () => {
    expect(
      summarize([
        { round: 1, length: 3, right: 3 },
        { round: 2, length: 4, right: 2 },
      ]),
    ).toEqual({ rounds: 2, items: 7, right: 5, accuracy: 71, perfect: 1, span: 3 });
    expect(describeSettings(normalizeSettings({ set: 'close', speed: 'fast' }))).toBe('from 3 · sound-alikes · fast');
  });
});
