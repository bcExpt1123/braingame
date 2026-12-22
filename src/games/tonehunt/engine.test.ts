import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createGame, finishTrial, redeal, isDone, makeTrial, MAX_GAP, MIN_GAP, nextGap, scoreTrial, semis, SLOT_MS, sequenceStartMs, slotAt, summarize, targetSlots, trialLengthMs } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ length: 5, gap: 'x', trials: 0 })).toEqual({ length: 12, gap: 'medium', trials: 10 });
    expect(normalizeSettings({ length: 16, gap: 'narrow', trials: 15 })).toEqual({ length: 16, gap: 'narrow', trials: 15 });
    expect(describeSettings(normalizeSettings({}))).toBe('12 tones · medium gap · 10 trials');
  });
});

describe('trials', () => {
  it('places about a quarter targets, never first and never two in a row', () => {
    for (let seed = 0; seed < 30; seed++) {
      for (const len of [8, 12, 16]) {
        const f = targetSlots(len, seededRng(seed));
        expect(f).toHaveLength(len);
        expect(f[0]).toBe(false);
        expect(f.filter(Boolean)).toHaveLength(Math.max(2, Math.round(len / 4)));
        expect(f.some((x, i) => x && f[i - 1])).toBe(false);
      }
    }
  });
  it('puts other tones one or two gaps from the target', () => {
    const t = makeTrial(16, 1.5, seededRng(3));
    t.tones.forEach((f, i) => {
      const st = 12 * Math.log2(f / t.target);
      if (t.isTarget[i]) expect(st).toBeCloseTo(0, 6);
      else expect([1.5, 3]).toContainEqual(Math.round(Math.abs(st) * 100) / 100);
    });
    expect(semis(440, 12)).toBeCloseTo(880);
  });
  it('maps time to slots', () => {
    const t = makeTrial(8, 2, seededRng(1));
    expect(slotAt(t, sequenceStartMs - 1)).toBe(-1);
    expect(slotAt(t, sequenceStartMs)).toBe(0);
    expect(slotAt(t, sequenceStartMs + SLOT_MS * 3 + 10)).toBe(3);
    expect(slotAt(t, sequenceStartMs + SLOT_MS * 8)).toBe(-1);
    expect(trialLengthMs(t)).toBeGreaterThan(sequenceStartMs + SLOT_MS * 8);
  });
});

describe('scoring trials and the staircase', () => {
  it('counts hits, misses and false taps', () => {
    const t = makeTrial(8, 2, seededRng(2));
    const taps = t.isTarget.map((x, i) => (x ? i !== t.isTarget.indexOf(true) : i === 0));
    const r = scoreTrial(t, taps);
    expect(r.targets).toBe(2);
    expect(r).toMatchObject({ hits: 1, misses: 1, falseTaps: 1 });
  });
  it('narrows after a perfect trial and widens after two mistakes, within limits', () => {
    expect(nextGap(2, 0)).toBe(1.5);
    expect(nextGap(2, 1)).toBe(2);
    expect(nextGap(2, 2)).toBe(2.6);
    expect(nextGap(0.3, 0)).toBe(MIN_GAP);
    expect(nextGap(5.5, 3)).toBe(MAX_GAP);
  });
  it('plays through the trials and summarizes', () => {
    const rng = seededRng(7);
    let s = createGame(normalizeSettings({ trials: 6, gap: 'wide' }), rng);
    // Perfect, perfect, then all wrong, then perfect to the end.
    const plan = [true, true, false, true, true, true];
    for (const good of plan) {
      const taps = s.trial.isTarget.map((x) => (good ? x : !x));
      s = finishTrial(s, taps, rng).state;
    }
    expect(isDone(s)).toBe(true);
    const sum = summarize(s);
    expect(sum.falseTaps).toBeGreaterThan(0);
    expect(sum.bestGapCents).toBeLessThan(400);
    expect(sum.finalGapCents).toBe(Math.round(s.gap * 100));
    expect(s.results[0].gap).toBe(4);
    expect(s.results[1].gap).toBe(3);
    expect(s.results[2].gap).toBe(2.25);
    expect(s.results[3].gap).toBe(2.93);
  });

  it('deals a new sequence at the same gap after a pause', () => {
    const s0 = createGame(normalizeSettings({ length: 16 }), seededRng(2));
    const s1 = redeal(s0, seededRng(3));
    expect(s1.trial).not.toEqual(s0.trial);
    expect(s1.trial.tones).toHaveLength(16);
    expect(s1.trial.gap).toBe(s0.trial.gap);
    expect(s1.results).toEqual(s0.results);
  });
});
