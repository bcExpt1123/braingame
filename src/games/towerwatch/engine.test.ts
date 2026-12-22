import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createGame, currentTower, isDone, makeTower, redeal, speedBonus, STYLES, studyMs, summarize, tap, timeout, windowName } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('fills defaults and rejects unknown values', () => {
    expect(normalizeSettings(undefined)).toEqual({ windows: 20, blankMs: 500, rounds: 15, limitSec: 10 });
    expect(normalizeSettings({ windows: 16, blankMs: 300, rounds: 4, limitSec: 1 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ windows: '30', blankMs: 1000, rounds: 20, limitSec: 5 })).toEqual({ windows: 30, blankMs: 1000, rounds: 20, limitSec: 5 });
    expect(describeSettings(normalizeSettings({}))).toBe('20 windows · blank 500 ms · 15 rounds · 10 s');
  });
});

describe('towers', () => {
  it('change exactly one window to a different style', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 200; i++) {
      const t = makeTower(4, 5, rng);
      expect(t.before.length).toBe(20);
      const diffs = t.before.map((s, j) => (s !== t.after[j] ? j : -1)).filter((j) => j >= 0);
      expect(diffs).toEqual([t.changed]);
      for (const s of [...t.before, ...t.after]) expect(STYLES).toContain(s);
    }
  });
  it('change every position and every style over many towers', () => {
    const rng = seededRng(2);
    const pos = new Set<number>();
    const to = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const t = makeTower(3, 4, rng);
      pos.add(t.changed);
      to.add(t.after[t.changed]);
    }
    expect(pos.size).toBe(12);
    expect(to.size).toBe(STYLES.length);
  });
  it('size the tower from the settings and study longer for more windows', () => {
    const s = createGame(normalizeSettings({ windows: 30, rounds: 10 }), seededRng(3));
    expect(s.towers.length).toBe(10);
    expect([s.towers[0].cols, s.towers[0].rows]).toEqual([5, 6]);
    expect(studyMs(12)).toBe(2220);
    expect(studyMs(30)).toBe(3300);
    expect(windowName({ cols: 4 }, 6)).toBe('floor 2 from the top, window 3');
  });
});

describe('rounds', () => {
  it('counts each wrong window once, ignores taps off the tower, and scores the find', () => {
    let s = createGame(normalizeSettings({ rounds: 10, limitSec: 10 }), seededRng(4));
    const t = currentTower(s)!;
    const wrong = (t.changed + 1) % 20;
    let r = tap(s, wrong, 500);
    expect(r.outcome).toBe('wrong');
    s = r.state;
    expect(tap(s, wrong, 600).outcome).toBe('ignored');
    expect(tap(s, 20, 600).outcome).toBe('ignored');
    expect(tap(s, -1, 600).outcome).toBe('ignored');
    r = tap(s, t.changed, 2500);
    expect(r.outcome).toBe('found');
    if (r.outcome !== 'found') return;
    expect(r.record).toMatchObject({ found: true, wrongTaps: 1, rtMs: 2500, speedBonus: 38, from: t.before[t.changed], to: t.after[t.changed] });
    expect(r.state.wrongTapped).toEqual([]);
    s = timeout(r.state)!.state;
    expect(s.records[1]).toMatchObject({ found: false, speedBonus: 0 });
    while (!isDone(s)) {
      const r2 = tap(s, currentTower(s)!.changed, 5000);
      s = r2.state;
    }
    expect(timeout(s)).toBeNull();
    expect(summarize(s)).toEqual({ rounds: 10, found: 9, missed: 1, wrongTaps: 1, accuracy: 90, speedBonus: 38 + 8 * 25, medianRtMs: 5000 });
    expect(speedBonus(0, 5000)).toBe(50);
  });

  it('deals a new tower for the round after a pause, keeping its wrong taps', () => {
    const s0 = createGame(normalizeSettings({ windows: 30, rounds: 10 }), seededRng(4));
    const t0 = currentTower(s0)!;
    const wrong = (t0.changed + 1) % t0.before.length;
    const s1 = tap(s0, wrong, 100).state;
    const s2 = redeal(s1, seededRng(9));
    const t2 = currentTower(s2)!;
    expect(t2).not.toEqual(t0);
    expect([t2.cols, t2.rows]).toEqual([t0.cols, t0.rows]);
    expect(s2.towers.slice(1)).toEqual(s0.towers.slice(1));
    expect(s2.wrongTapped).toEqual([]);
    expect(summarize(s2).wrongTaps).toBe(1);
    const r = tap(s2, t2.changed, 1000);
    expect(r.outcome).toBe('found');
    if (r.outcome !== 'found') return;
    expect(r.record.wrongTaps).toBe(1);
    expect(r.state.carriedWrong).toBe(0);
  });
});
