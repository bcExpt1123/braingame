import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createRound, gridFor, maxTray, pickItem, summarize } from './engine';
import { ITEMS } from './items';
import { describeSettings, GROWTH, normalizeSettings, START_COUNTS } from './settings';

const base = normalizeSettings({});

describe('items', () => {
  it('has 24 different items', () => {
    expect(new Set(ITEMS.map((i) => i.label)).size).toBe(24);
    expect(ITEMS.every((it, i) => it.id === i)).toBe(true);
  });
});

describe('tray size', () => {
  it('grows until every item is picked', () => {
    expect(maxTray({ start: 4, growEvery: 0 })).toBe(4);
    expect(maxTray({ start: 4, growEvery: 2 })).toBe(7);
    expect(maxTray({ start: 8, growEvery: 2 })).toBe(15);
    expect(maxTray({ start: 6, growEvery: 3 })).toBe(8);
    for (const start of START_COUNTS)
      for (const growEvery of GROWTH) {
        const { cols, rows } = gridFor({ start, growEvery });
        expect(cols * rows).toBeGreaterThan(maxTray({ start, growEvery }));
        expect(maxTray({ start, growEvery })).toBeLessThanOrEqual(ITEMS.length);
      }
  });
});

describe('a round', () => {
  it('reshuffles after each pick, grows every N picks and is cleared when all are picked', () => {
    for (const start of START_COUNTS)
      for (const growEvery of GROWTH) {
        const settings = { ...base, start, growEvery };
        const rng = seededRng(start * 10 + growEvery);
        let s = createRound(settings, rng);
        const { cols, rows } = gridFor(settings);
        while (!s.end) {
          const id = s.tray.find((t) => !s.picked.includes(t))!;
          const r = pickItem(s, settings, id, rng);
          expect(r.unique).toBe(true);
          expect(r.state.tray.length).toBe(s.tray.length + (r.added != null ? 1 : 0));
          if (growEvery && r.state.picked.length % growEvery === 0) expect(r.added).not.toBeNull();
          expect(new Set(r.state.cells).size).toBe(r.state.tray.length);
          expect(r.state.cells.every((c) => c >= 0 && c < cols * rows)).toBe(true);
          if (!r.state.end) expect(r.state.cells.some((c, i) => c !== s.cells[i])).toBe(true);
          s = r.state;
        }
        expect(s.end).toEqual({ kind: 'cleared' });
        expect(s.picked.length).toBe(maxTray(settings));
        expect(new Set(s.tray).size).toBe(s.tray.length);
      }
  });
  it('ends on a repeat, and ignores picks after the end', () => {
    let s = createRound(base, seededRng(3));
    const first = s.tray[0];
    s = pickItem(s, base, first, seededRng(4)).state;
    const r = pickItem(s, base, first);
    expect(r.unique).toBe(false);
    expect(r.state.end).toEqual({ kind: 'repeat', id: first });
    expect(pickItem(r.state, base, r.state.tray[1]).state).toBe(r.state);
  });
});

describe('summarize', () => {
  it('totals the rounds', () => {
    expect(
      summarize([
        { round: 1, picks: 5, cleared: false, tray: 6, points: 100 },
        { round: 2, picks: 8, cleared: true, tray: 8, points: 200 },
      ]),
    ).toEqual({ rounds: 2, picks: 13, cleared: 1, bestRound: 8, meanPicks: 6.5 });
    expect(summarize([]).meanPicks).toBe(0);
  });
});

describe('settings', () => {
  it('normalizes bad input, keeping 0 for no growth', () => {
    expect(normalizeSettings({ start: 7, growEvery: 0, rounds: '8' })).toEqual({ start: 4, growEvery: 0, rounds: 8 });
    expect(normalizeSettings({ growEvery: null })).toEqual(base);
    expect(describeSettings(base)).toBe('4 items · +1 every 2 · 5 rounds');
  });
});
