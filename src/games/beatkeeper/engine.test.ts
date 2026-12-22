import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createPattern, eighthMs, hitPoints, judge, nextLength, summarize, type Note } from './engine';
import { describeSettings, MAX_LENGTH, MIN_LENGTH, normalizeSettings, PAD_COUNTS } from './settings';

describe('createPattern', () => {
  it('puts notes on an eighth-note grid, never 3 alike in a row, using every pad', () => {
    for (const pads of PAD_COUNTS)
      for (let length = MIN_LENGTH; length <= MAX_LENGTH; length++) {
        const rng = seededRng(pads * 100 + length);
        for (let k = 0; k < 20; k++) {
          const p = createPattern(length, pads, 100, rng);
          expect(p).toHaveLength(length);
          expect(p[0].t).toBe(0);
          const e = eighthMs(100);
          for (let i = 1; i < p.length; i++) {
            const steps = (p[i].t - p[i - 1].t) / e;
            expect(Math.abs(steps - Math.round(steps))).toBeLessThan(0.02);
            expect(Math.round(steps)).toBeGreaterThanOrEqual(1);
            if (i >= 2) expect(p[i].pad === p[i - 1].pad && p[i].pad === p[i - 2].pad).toBe(false);
          }
          expect(p.every((n) => n.pad >= 0 && n.pad < pads)).toBe(true);
          if (length >= 4) expect(new Set(p.map((n) => n.pad)).size).toBe(Math.min(pads, length));
        }
      }
  });
});

describe('judge', () => {
  const pattern: Note[] = [{ pad: 0, t: 0 }, { pad: 1, t: 300 }, { pad: 0, t: 600 }, { pad: 2, t: 1200 }];
  it('counts time from the first tap, so a late start is fine', () => {
    const j = judge(pattern, [{ pad: 0, t: 5000 }, { pad: 1, t: 5310 }, { pad: 0, t: 5590 }, { pad: 2, t: 6200 }], 100);
    expect(j.hits).toBe(4);
    expect(j.notes.map((n) => n.errMs)).toEqual([0, 10, -10, 0]);
    expect(j.medianErrMs).toBe(10);
    expect(j.points).toBe(20 + 19 + 19 + 20);
  });
  it('misses wrong pads, taps outside the window and missing taps', () => {
    const j = judge(pattern, [{ pad: 0, t: 0 }, { pad: 2, t: 300 }, { pad: 0, t: 750 }], 100);
    expect(j.notes.map((n) => n.hit)).toEqual([true, false, false, false]);
    expect(j.notes[3].tapT).toBeNull();
    expect(judge(pattern, [], 100).hits).toBe(0);
  });
  it('scores 10 to 20 per hit by timing', () => {
    expect(hitPoints(0, 100)).toBe(20);
    expect(hitPoints(-50, 100)).toBe(15);
    expect(hitPoints(100, 100)).toBe(10);
  });
});

describe('length', () => {
  it('grows after a perfect playback and shrinks after a poor one, within limits', () => {
    expect(nextLength(4, 4)).toBe(5);
    expect(nextLength(4, 2)).toBe(4);
    expect(nextLength(5, 2)).toBe(4);
    expect(nextLength(MIN_LENGTH, 0)).toBe(MIN_LENGTH);
    expect(nextLength(MAX_LENGTH, MAX_LENGTH)).toBe(MAX_LENGTH);
  });
  it('summarizes', () => {
    expect(
      summarize([
        { round: 1, length: 3, hits: 3, points: 55, medianErrMs: 20 },
        { round: 2, length: 4, hits: 4, points: 70, medianErrMs: 40 },
        { round: 3, length: 5, hits: 1, points: 20, medianErrMs: 0 },
      ]),
    ).toEqual({ rounds: 3, notes: 12, hits: 8, accuracy: 67, perfect: 2, longestPerfect: 4, medianErrMs: 30 });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ pads: 5, startLength: '6', tempo: 'fast', tolerance: 'x' })).toEqual({ pads: 3, startLength: 6, tempo: 'fast', tolerance: 'normal' });
    expect(describeSettings(normalizeSettings(null))).toBe('3 pads · from 3 notes · 100 bpm · ±110 ms');
  });
});
