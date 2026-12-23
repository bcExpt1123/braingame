import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createMelody, eighthMs, gapTolerance, judge, nextLength, SCALE, summarize } from './engine';
import { describeSettings, MAX_LENGTH, normalizeSettings } from './settings';

describe('createMelody', () => {
  it('builds rhythms on the eighth grid with at least two kinds of gaps', () => {
    const rng = seededRng(3);
    for (let len = 3; len <= MAX_LENGTH; len++)
      for (let k = 0; k < 30; k++) {
        const m = createMelody(len, 96, rng);
        expect(m).toHaveLength(len);
        expect(m[0].t).toBe(0);
        const gaps = m.slice(1).map((n, i) => n.t - m[i].t);
        for (const g of gaps) expect(Math.round(g / eighthMs(96)) * eighthMs(96)).toBeCloseTo(g, -1);
        expect(new Set(gaps.map((g) => Math.round(g / eighthMs(96)))).size).toBeGreaterThanOrEqual(2);
        for (const n of m) expect(n.pitch >= 0 && n.pitch < SCALE.length).toBe(true);
        for (let i = 1; i < m.length; i++) expect(Math.abs(m[i].pitch - m[i - 1].pitch)).toBeLessThanOrEqual(2);
      }
  });
});

describe('judge', () => {
  const melody = [
    { pitch: 2, t: 0, steps: 2 },
    { pitch: 3, t: 600, steps: 1 },
    { pitch: 4, t: 900, steps: 3 },
    { pitch: 3, t: 1800, steps: 2 },
  ];
  it('judges gap by gap, so one late tap costs one note', () => {
    const taps = [1000, 1600, 2100, 3000];
    const j = judge(melody, taps, 120);
    expect(j.notes.map((n) => n.hit)).toEqual([true, true, false, true]);
    expect(j.notes.map((n) => n.errMs)).toEqual([null, 0, 200, 0]);
    expect(j.points).toBe(10 + 20 + 20);
  });
  it('gives long gaps more room, and misses missing taps', () => {
    expect(gapTolerance(900, 120)).toBe(135);
    const j = judge(melody, [0, 600, 900, 1930], 120);
    expect(j.notes[3]).toMatchObject({ hit: true, errMs: 130 });
    const short = judge(melody, [0, 610], 120);
    expect(short.hits).toBe(2);
    expect(short.notes[2]).toMatchObject({ tapT: null, hit: false, points: 0 });
    expect(short.medianErrMs).toBe(10);
  });
  it('grows the melody only after a full one', () => {
    expect(nextLength(4, 4)).toBe(5);
    expect(nextLength(4, 3)).toBe(4);
    expect(nextLength(MAX_LENGTH, MAX_LENGTH)).toBe(MAX_LENGTH);
  });
  it('summarizes', () => {
    const s = summarize([
      { round: 1, length: 4, hits: 4, points: 70, medianErrMs: 20 },
      { round: 2, length: 5, hits: 3, points: 40, medianErrMs: 40 },
    ]);
    expect(s).toEqual({ rounds: 2, notes: 9, hits: 7, accuracy: 78, perfect: 1, longestPerfect: 4, medianErrMs: 30 });
    expect(describeSettings(normalizeSettings({ tempo: 'fast' }))).toBe('from 4 notes · 116 bpm · ±120 ms');
  });
});
