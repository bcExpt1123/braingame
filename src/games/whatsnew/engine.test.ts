import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createGame, currentAdded, isDone, itemName, MIN_STUDY_MS, pick, redeal, sceneBefore, SLOTS, studyMs, summarize } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ start: 5, study: 'normal', rounds: 15 });
    expect(normalizeSettings({ start: 4, study: 'brief', rounds: 9 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ start: '7', study: 'short', rounds: 20 })).toEqual({ start: 7, study: 'short', rounds: 20 });
    expect(describeSettings(normalizeSettings({}))).toBe('start 5 · normal study · 15 rounds');
  });
});

describe('scene', () => {
  it('starts with the set number of objects and adds one per round, all different and on distinct spots', () => {
    for (const [start, rounds] of [[3, 10], [7, 20]]) {
      const s = createGame(normalizeSettings({ start, rounds }), seededRng(start));
      expect(s.initial.length).toBe(start);
      expect(s.added.length).toBe(rounds);
      const all = [...s.initial, ...s.added];
      expect(new Set(all.map((it) => it.slot)).size).toBe(all.length);
      expect(new Set(all.map((it) => it.shape + it.color)).size).toBe(all.length);
      for (const it of all) expect(it.slot).toBeLessThan(SLOTS);
    }
  });
  it('grows the scene with every round, right or wrong', () => {
    let s = createGame(normalizeSettings({ start: 3, rounds: 10 }), seededRng(1));
    expect(sceneBefore(s).length).toBe(3);
    s = pick(s, currentAdded(s)!.slot, 900)!.state;
    expect(sceneBefore(s).length).toBe(4);
    s = pick(s, sceneBefore(s)[0].slot, 900)!.state;
    expect(sceneBefore(s).length).toBe(5);
  });
  it('studies longer for bigger scenes, with a floor', () => {
    expect(studyMs('normal', 3)).toBe(MIN_STUDY_MS);
    expect(studyMs('normal', 10)).toBe(4000);
    expect(studyMs('short', 20)).toBe(5000);
    expect(studyMs('long', 20)).toBe(12000);
  });
});

describe('picks', () => {
  it('scores 10 per object in the scene, ignores empty spots and counts timeouts', () => {
    let s = createGame(normalizeSettings({ start: 5, rounds: 10 }), seededRng(2));
    const used = new Set([...sceneBefore(s), currentAdded(s)!].map((it) => it.slot));
    const empty = Array.from({ length: SLOTS }, (_, i) => i).find((i) => !used.has(i))!;
    expect(pick(s, empty, 100)).toBeNull();
    let r = pick(s, currentAdded(s)!.slot, 1234)!;
    expect(r.record).toMatchObject({ size: 6, correct: true, points: 60, rtMs: 1234 });
    r = pick(r.state, sceneBefore(r.state)[0].slot, 800)!;
    expect(r.record).toMatchObject({ size: 7, correct: false, points: 0 });
    r = pick(r.state, null, 10000)!;
    expect(r.record).toMatchObject({ size: 8, given: null, correct: false });
    s = r.state;
    while (!isDone(s)) s = pick(s, currentAdded(s)!.slot, 2000)!.state;
    expect(pick(s, 0, 1)).toBeNull();
    // Right picks at sizes 6, 9, 10 … 15.
    expect(summarize(s)).toEqual({ rounds: 10, correct: 8, wrong: 1, timeouts: 1, accuracy: 80, points: 10 * (6 + 9 + 10 + 11 + 12 + 13 + 14 + 15), bestSize: 15, medianRtMs: 2000 });
  });
  it('names objects by color and shape', () => {
    expect(itemName({ shape: 'star', color: '#3b82f6' })).toBe('blue star');
  });

  it('swaps the new object for an unused one on a free spot after a pause', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s0 = createGame(normalizeSettings({ start: 7, rounds: 20 }), seededRng(seed));
      const s1 = redeal(s0, seededRng(seed + 100));
      const before = currentAdded(s0)!;
      const after = currentAdded(s1)!;
      expect(after.slot).not.toBe(before.slot);
      expect(`${after.shape}${after.color}`).not.toBe(`${before.shape}${before.color}`);
      const all = [...s1.initial, ...s1.added];
      expect(new Set(all.map((it) => it.slot)).size).toBe(all.length);
      expect(new Set(all.map((it) => `${it.shape}${it.color}`)).size).toBe(all.length);
      expect(s1.added.slice(1)).toEqual(s0.added.slice(1));
      expect(sceneBefore(s1)).toEqual(sceneBefore(s0));
    }
  });
});
