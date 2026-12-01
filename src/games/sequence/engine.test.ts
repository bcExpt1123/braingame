import { describe, expect, it } from 'vitest';
import {
  bestSpan,
  buildSequence,
  createGame,
  enter,
  expectedOrder,
  itemLabel,
  MAX_LENGTH,
  sequenceText,
  summarize,
  type RoundRecord,
  type SequenceState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so sequences are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Enters the whole expected answer; returns the last result. */
function recall(s: SequenceState, rng = seeded(1)) {
  let r: ReturnType<typeof enter> = { state: s, outcome: 'ignored' };
  for (const item of expectedOrder(s)) {
    r = enter(r.state, item, 1000, rng);
  }
  return r;
}

/** Enters a wrong first item. */
function fail(s: SequenceState, rng = seeded(2)) {
  const wrong = (expectedOrder(s)[0] + 1) % s.itemCount;
  return enter(s, wrong, 500, rng);
}

describe('buildSequence', () => {
  it('has the right length, stays in range and never repeats an item back to back', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const count of [9, 10, 16]) {
        const seq = buildSequence(12, count, seeded(seed));
        expect(seq).toHaveLength(12);
        seq.forEach((x, i) => {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(count);
          if (i > 0) expect(x).not.toBe(seq[i - 1]);
        });
      }
    }
  });
});

describe('enter', () => {
  it('grows the sequence by one after a correct recall', () => {
    const s = createGame(normalizeSettings({ startLength: 3 }), seeded(3));
    expect(s.itemCount).toBe(9);
    const first = enter(s, expectedOrder(s)[0], 100);
    expect(first.outcome).toBe('progress');
    expect(first.state.input).toHaveLength(1);
    const r = recall(s);
    expect(r.outcome).toBe('recalled');
    expect(r.record).toMatchObject({ length: 3, correct: true, timeMs: 1000 });
    expect(r.state.length).toBe(4);
    expect(r.state.sequence).toHaveLength(4);
    expect(r.state.input).toEqual([]);
    expect(r.state.livesLeft).toBe(2);
  });
  it('ends the attempt at the first wrong item and keeps the length', () => {
    const s = createGame(normalizeSettings({ startLength: 4, lives: 2 }), seeded(4));
    const r = fail(s);
    expect(r.outcome).toBe('wrong');
    expect(r.record).toMatchObject({ length: 4, correct: false, entered: [r.record!.entered[0]] });
    expect(r.state.livesLeft).toBe(1);
    expect(r.state.length).toBe(4);
    expect(r.state.over).toBe(false);
    const end = fail(r.state);
    expect(end.state.over).toBe(true);
    expect(enter(end.state, 0, 0).outcome).toBe('ignored');
  });
  it('expects the reverse order in backward mode', () => {
    const s = createGame(normalizeSettings({ order: 'backward', startLength: 4 }), seeded(5));
    expect(expectedOrder(s)).toEqual([...s.sequence].reverse());
    expect(enter(s, s.sequence[0], 0).outcome).toBe('wrong'); // the first item shown is entered last
    expect(recall(s).outcome).toBe('recalled');
  });
  it('uses digits 0–9 in digits mode and ignores items out of range', () => {
    const s = createGame(normalizeSettings({ mode: 'digits' }), seeded(6));
    expect(s.itemCount).toBe(10);
    expect(enter(s, 10, 0).outcome).toBe('ignored');
    expect(enter(s, -1, 0).outcome).toBe('ignored');
    expect(enter(s, 1.5, 0).outcome).toBe('ignored');
  });
  it('ends with a perfect run after recalling the longest sequence', () => {
    let s = createGame(normalizeSettings({ mode: 'digits', startLength: 5, lives: 1 }), seeded(7));
    while (!s.over) s = recall(s).state;
    expect(s.livesLeft).toBe(1);
    expect(bestSpan(s.rounds)).toBe(MAX_LENGTH);
    expect(s.rounds).toHaveLength(MAX_LENGTH - 4);
  });
});

describe('summarize', () => {
  const rec = (length: number, correct: boolean, timeMs: number): RoundRecord => ({ length, sequence: [], entered: [], correct, timeMs });
  it('counts recalls and mistakes, best span and time per item', () => {
    expect(summarize([rec(3, true, 1500), rec(4, true, 2000), rec(5, false, 900), rec(5, true, 4000)])).toEqual({
      attempts: 4,
      recalled: 3,
      mistakes: 1,
      bestSpan: 5,
      recalledItems: 12,
      msPerItem: Math.round((500 + 500 + 800) / 3),
    });
    expect(summarize([]).bestSpan).toBe(0);
  });
});

describe('settings and labels', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ mode: 'colors', grid: 5, order: 'sideways', startLength: 9, lives: 0, speed: 'warp' })).toEqual({
      mode: 'squares',
      grid: 3,
      order: 'forward',
      startLength: 5,
      lives: 1,
      speed: 'normal',
    });
    expect(describeSettings(normalizeSettings({ mode: 'digits', lives: 1, order: 'backward' }))).toBe('digits · backward · from 3 · 1 life · normal');
    expect(describeSettings(normalizeSettings({ grid: 4 }))).toBe('squares 4×4 · forward · from 3 · 2 lives · normal');
  });
  it('names cells by row and column, and digits as themselves', () => {
    expect(itemLabel('squares', 3, 0)).toBe('r1c1');
    expect(itemLabel('squares', 3, 5)).toBe('r2c3');
    expect(itemLabel('squares', 4, 15)).toBe('r4c4');
    expect(sequenceText('digits', 3, [4, 0, 7])).toBe('407');
    expect(sequenceText('squares', 3, [0, 8])).toBe('r1c1 r3c3');
  });
});
