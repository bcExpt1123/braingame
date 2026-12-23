import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { ALL_PATTERNS, makeRound, nextLength, patternName, placedRight, summarize } from './engine';
import { describeSettings, LENGTHS, normalizeSettings } from './settings';

describe('patterns and rounds', () => {
  it('has 12 distinct patterns with distinct names', () => {
    expect(ALL_PATTERNS).toHaveLength(12);
    expect(new Set(ALL_PATTERNS.map(patternName)).size).toBe(12);
  });
  it('deals distinct patterns and shuffled tiles that are never already in order', () => {
    const rng = seededRng(6);
    for (const len of LENGTHS)
      for (let k = 0; k < 50; k++) {
        const r = makeRound(len, rng);
        expect(r.sequence).toHaveLength(len);
        expect(new Set(r.sequence.map(patternName)).size).toBe(len);
        expect([...r.tiles].sort()).toEqual([...Array(len).keys()]);
        expect(r.tiles.every((t, i) => t === i)).toBe(false);
      }
  });
});

describe('scoring order and length', () => {
  it('counts places', () => {
    expect(placedRight([0, 1, 2, 3])).toBe(4);
    expect(placedRight([1, 0, 2, 3])).toBe(2);
    expect(placedRight([3, 2, 1, 0])).toBe(0);
  });
  it('adapts the length', () => {
    expect(nextLength(4, 4, true)).toBe(5);
    expect(nextLength(4, 2, true)).toBe(4);
    expect(nextLength(4, 1, true)).toBe(3);
    expect(nextLength(8, 8, true)).toBe(8);
    expect(nextLength(2, 0, true)).toBe(2);
    expect(nextLength(4, 4, false)).toBe(4);
  });
  it('summarizes', () => {
    const s = summarize(
      [
        { n: 1, length: 4, right: 4, perfect: true },
        { n: 2, length: 5, right: 2, perfect: false },
        { n: 3, length: 5, right: 5, perfect: true },
      ],
      6,
    );
    expect(s).toEqual({ rounds: 3, placed: 14, placedRight: 11, perfect: 2, longest: 5, finalLength: 6 });
  });
  it('normalizes settings', () => {
    expect(normalizeSettings({ length: 8, speed: 'fast', adaptive: false, rounds: 14 })).toEqual({ length: 8, speed: 'fast', adaptive: false, rounds: 14 });
    expect(describeSettings(normalizeSettings({ length: 1 }))).toBe('from 4 patterns · normal · 10 rounds');
  });
});
