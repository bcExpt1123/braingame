import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { ALL_ITEMS, createGame, currentTrial, endTrial, isDone, press, SAFE_START, sameItem, summarize, targetCount, type HoldTargetState } from './engine';
import { describeSettings, normalizeSettings, VARIABILITIES } from './settings';

describe('settings', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ trials: 7, frequency: 'x', variability: 3 })).toEqual({ trials: 80, frequency: 'some', variability: 'uneven' });
    expect(normalizeSettings({ trials: 120, frequency: 'rare', variability: 'wild' })).toEqual({ trials: 120, frequency: 'rare', variability: 'wild' });
    expect(describeSettings(normalizeSettings({}))).toBe('80 trials · sometimes target · uneven timing');
  });
});

describe('createGame', () => {
  it('has the right number of targets, none early and never two in a row', () => {
    for (const [trials, frequency, targets] of [[40, 'rare', 3], [80, 'some', 10], [120, 'often', 24]] as const) {
      for (let seed = 0; seed < 25; seed++) {
        const s = normalizeSettings({ trials, frequency });
        expect(targetCount(s)).toBe(targets);
        const g = createGame(s, seededRng(seed));
        expect(g.trials).toHaveLength(trials);
        expect(g.trials.filter((t) => t.target)).toHaveLength(targets);
        g.trials.slice(0, SAFE_START).forEach((t) => expect(t.target).toBe(false));
        g.trials.forEach((t, i) => {
          expect(sameItem(t.item, g.target)).toBe(t.target);
          if (i > 0) {
            expect(t.target && g.trials[i - 1].target).toBe(false);
            expect(sameItem(t.item, g.trials[i - 1].item)).toBe(false);
          }
        });
      }
    }
  });
  it('keeps trial lengths inside the timing range', () => {
    for (const v of VARIABILITIES) {
      const g = createGame(normalizeSettings({ variability: v.id, trials: 120 }), seededRng(3));
      for (const t of g.trials) {
        expect(t.durationMs).toBeGreaterThanOrEqual(v.minMs);
        expect(t.durationMs).toBeLessThanOrEqual(v.maxMs);
      }
      if (v.id === 'steady') expect(new Set(g.trials.map((t) => t.durationMs)).size).toBe(1);
      else expect(new Set(g.trials.map((t) => t.durationMs)).size).toBeGreaterThan(10);
    }
  });
  it('has 24 distinct images', () => {
    expect(new Set(ALL_ITEMS.map((i) => `${i.color}-${i.shape}`)).size).toBe(24);
  });
});

describe('press and endTrial', () => {
  const game = (): HoldTargetState => createGame(normalizeSettings({ trials: 40 }), seededRng(9));

  it('scores a press on another image as a hit and ignores a second press', () => {
    const g = game();
    const p = press(g, 321.4);
    expect(p.result).toBe('hit');
    expect(press(p.state, 500).result).toBeNull();
    const e = endTrial(p.state);
    expect(e.response).toEqual({ result: 'hit', rtMs: 321 });
    expect(e.state.pending).toBeNull();
  });
  it('resolves misses, holds and slips', () => {
    let g = game();
    const results: string[] = [];
    while (!isDone(g)) {
      const t = currentTrial(g)!;
      // Press on every target and every other non-target.
      if (t.target || g.responses.length % 2 === 0) g = press(g, 400).state;
      const r = endTrial(g);
      results.push(r.response!.result);
      g = r.state;
    }
    expect(results).toHaveLength(40);
    const s = summarize(g);
    expect(s.slips).toBe(targetCount(normalizeSettings({ trials: 40 })));
    expect(s.held).toBe(0);
    expect(s.holdRate).toBe(0);
    expect(s.hits + s.misses).toBe(40 - s.slips);
    expect(s.misses).toBeGreaterThan(0);
    expect(s.medianRtMs).toBe(400);
    expect(s.rtSdMs).toBe(0);
    expect(endTrial(g).done).toBe(true);
  });
  it('counts holding back on the target', () => {
    let g = game();
    while (!isDone(g)) {
      if (!currentTrial(g)!.target) g = press(g, 300 + g.responses.length * 10).state;
      g = endTrial(g).state;
    }
    const s = summarize(g);
    expect(s.held).toBe(targetCount(normalizeSettings({ trials: 40 })));
    expect(s.slips).toBe(0);
    expect(s.holdRate).toBe(100);
    expect(s.hitRate).toBe(100);
    expect(s.rtSdMs).toBeGreaterThan(0);
  });
});
