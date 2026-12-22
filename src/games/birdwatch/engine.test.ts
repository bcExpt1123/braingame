import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, CELL, COLS, createGame, isDone, makeTrial, redeal, MAX_FLASH_MS, MIN_FLASH_MS, nextFlash, oddBird, ROWS, spotPoints, summarize } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ birds: 5, startMs: 'x', trials: 99 })).toEqual({ birds: 12, startMs: 400, trials: 20 });
    expect(normalizeSettings({ birds: 24, startMs: 250, trials: 30 })).toEqual({ birds: 24, startMs: 250, trials: 30 });
    expect(describeSettings(normalizeSettings({}))).toBe('12 birds · start 400 ms · 20 trials');
  });
});

describe('makeTrial', () => {
  it('places one odd bird among identical ones, each in its own cell', () => {
    for (let seed = 0; seed < 40; seed++) {
      const birds = [8, 12, 16, 24][seed % 4];
      const t = makeTrial(birds, 300, seededRng(seed));
      expect(t.birds).toHaveLength(birds);
      expect(new Set(t.birds.map((b) => b.cell)).size).toBe(birds);
      expect(t.birds.filter((b) => b.odd)).toHaveLength(1);
      const same = t.birds.filter((b) => !b.odd);
      for (const b of same) expect(b.look).toEqual(same[0].look);
      const odd = oddBird(t).look;
      const base = same[0].look;
      const diffs = (['color', 'right', 'wingsUp'] as const).filter((k) => odd[k] !== base[k]);
      expect(diffs).toHaveLength(1);
      expect({ color: 'color', right: 'facing', wingsUp: 'wings' }[diffs[0]]).toBe(t.feature);
      for (const b of t.birds) {
        const cx = (b.cell % COLS) * CELL + CELL / 2;
        const cy = Math.floor(b.cell / COLS) * CELL + CELL / 2;
        expect(Math.abs(b.x - cx)).toBeLessThanOrEqual(CELL * 0.18);
        expect(Math.abs(b.y - cy)).toBeLessThanOrEqual(CELL * 0.18);
        expect(b.cell).toBeLessThan(COLS * ROWS);
      }
    }
  });
});

describe('staircase and points', () => {
  it('shortens after a right spot and lengthens after a miss, within limits', () => {
    expect(nextFlash(400, true)).toBe(340);
    expect(nextFlash(400, false)).toBe(500);
    expect(nextFlash(55, true)).toBe(MIN_FLASH_MS);
    expect(nextFlash(1100, false)).toBe(MAX_FLASH_MS);
  });
  it('gives more points at shorter flashes', () => {
    expect(spotPoints(400)).toBe(20);
    expect(spotPoints(200)).toBe(30);
    expect(spotPoints(50)).toBe(90);
    expect(spotPoints(10)).toBe(90);
  });
});

describe('answer', () => {
  it('scores spots, follows the staircase and ends after the trials', () => {
    const rng = seededRng(4);
    let s = createGame(normalizeSettings({ trials: 15, startMs: 400 }), rng);
    const r1 = answer(s, oddBird(s.trial).cell, 812.6, rng);
    expect(r1.record).toMatchObject({ correct: true, flashMs: 400, points: 20, rtMs: 813 });
    expect(r1.state.flashMs).toBe(340);
    expect(r1.state.trial.flashMs).toBe(340);
    const wrongCell = r1.state.trial.birds.find((b) => !b.odd)!.cell;
    const r2 = answer(r1.state, wrongCell, 500, rng);
    expect(r2.record).toMatchObject({ correct: false, given: wrongCell, points: 0 });
    expect(r2.state.flashMs).toBe(425);
    const r3 = answer(r2.state, null, 5000, rng);
    expect(r3.record.given).toBeNull();
    s = r3.state;
    while (!isDone(s)) s = answer(s, oddBird(s.trial).cell, 600, rng).state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 13, wrong: 1, timeouts: 1, accuracy: 87 });
    expect(sum.bestFlashMs).toBe(Math.min(...s.records.filter((r) => r.correct).map((r) => r.flashMs)));
    expect(sum.finalFlashMs).toBe(s.flashMs);
    expect(sum.points).toBe(s.records.reduce((a, r) => a + r.points, 0));
  });

  it('deals a new flock at the same flash time after a pause', () => {
    const s0 = createGame(normalizeSettings({ birds: 16 }), seededRng(3));
    const s1 = redeal(s0, seededRng(4));
    expect(s1.trial).not.toEqual(s0.trial);
    expect(s1.trial.birds).toHaveLength(16);
    expect(s1.trial.flashMs).toBe(s0.trial.flashMs);
    expect(s1.records).toEqual(s0.records);
  });
});
