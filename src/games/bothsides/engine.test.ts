import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { addFalseAlarm, addHit, addMiss, emptyTally, GAPS, gapPercent, hitPoints, isMatch, nextAxis, nextFrame, stepGap, type Frame } from './engine';
import type { Feature } from './settings';

function run(feature: Feature, n: number, seed = 7): Frame[] {
  const rng = seededRng(seed);
  const out: Frame[] = [];
  let prev: Frame | null = null;
  for (let i = 0; i < n; i++) {
    prev = nextFrame(feature, prev, 'lr', rng);
    out.push(prev);
  }
  return out;
}

describe('isMatch', () => {
  const a = { shape: 'circle', color: '#3f8ee8' } as const;
  it('compares only the chosen feature', () => {
    expect(isMatch('shape', a, { shape: 'circle', color: '#e2453b' })).toBe(true);
    expect(isMatch('color', a, { shape: 'star', color: '#3f8ee8' })).toBe(true);
    expect(isMatch('both', a, { shape: 'circle', color: '#e2453b' })).toBe(false);
    expect(isMatch('both', a, { ...a })).toBe(true);
  });
});

describe('nextFrame', () => {
  for (const feature of ['shape', 'color', 'both'] as const) {
    it(`labels matches correctly and never repeats a side (${feature})`, () => {
      const frames = run(feature, 400);
      frames.forEach((f, i) => {
        expect(f.match).toBe(isMatch(feature, f.a, f.b));
        if (i > 0) {
          const p = frames[i - 1];
          expect(p.match && f.match).toBe(false);
          expect(p.a.shape === f.a.shape && p.a.color === f.a.color).toBe(false);
          expect(p.b.shape === f.b.shape && p.b.color === f.b.color).toBe(false);
        }
      });
      const share = frames.filter((f) => f.match).length / frames.length;
      expect(share).toBeGreaterThan(0.12);
      expect(share).toBeLessThan(0.3);
    });
  }
  it('deals lures in "both" mode', () => {
    const lures = run('both', 400).filter((f) => !f.match && (f.a.shape === f.b.shape || f.a.color === f.b.color));
    expect(lures.length).toBeGreaterThan(40);
  });
  it('keeps the axis it is given', () => {
    expect(nextFrame('shape', null, 'tb', seededRng(1)).axis).toBe('tb');
  });
});

describe('nextAxis', () => {
  it('stays put unless mixed, and mixed flips only after a match', () => {
    expect(nextAxis('lr', 'tb', true)).toBe('lr');
    expect(nextAxis('tb', 'lr', false)).toBe('tb');
    expect(nextAxis('mixed', 'lr', false)).toBe('lr');
    expect(nextAxis('mixed', 'lr', true)).toBe('tb');
    expect(nextAxis('mixed', 'tb', true)).toBe('lr');
  });
});

describe('stepGap', () => {
  it('widens after two catches and narrows after a miss', () => {
    let s = { level: 2, streak: 0 };
    s = stepGap(s, true);
    expect(s).toEqual({ level: 2, streak: 1 });
    s = stepGap(s, true);
    expect(s).toEqual({ level: 3, streak: 0 });
    s = stepGap(s, false);
    expect(s).toEqual({ level: 2, streak: 0 });
  });
  it('stays within the gap steps', () => {
    expect(stepGap({ level: 0, streak: 0 }, false).level).toBe(0);
    expect(stepGap({ level: GAPS.length - 1, streak: 1 }, true).level).toBe(GAPS.length - 1);
  });
});

describe('tally', () => {
  it('adds points for catches and takes them for false alarms', () => {
    let t = emptyTally();
    t = addHit(t, GAPS[0], 400);
    t = addHit(t, GAPS[3], 500);
    t = addMiss(t);
    t = addFalseAlarm(t);
    expect(t).toMatchObject({ hits: 2, misses: 1, falseAlarms: 1, widestHit: GAPS[3], rts: [400, 500] });
    expect(t.points).toBe(hitPoints(GAPS[0]) + hitPoints(GAPS[3]) - 5);
  });
  it('scores wider gaps higher', () => {
    expect(hitPoints(GAPS[0])).toBe(15);
    expect(hitPoints(GAPS[GAPS.length - 1])).toBe(28);
    expect(gapPercent(0.54)).toBe(54);
  });
});
