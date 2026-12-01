import { describe, expect, it } from 'vitest';
import {
  blockLength,
  blockResult,
  buildBlock,
  classify,
  createGame,
  currentTrial,
  endTrial,
  isDone,
  itemLabel,
  ITEM_COUNT,
  nextLevel,
  press,
  summarize,
  TARGETS_PER_BLOCK,
  type NBackState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so blocks are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays the current block to its end: presses on matches, plus on `extraPresses` non-matches, and skips `skipMatches` matches. */
function playBlock(s: NBackState, opts: { skipMatches?: number; extraPresses?: number } = {}, rng = seeded(99)) {
  let skip = opts.skipMatches ?? 0;
  let extra = opts.extraPresses ?? 0;
  const blocks = s.blocks.length;
  let r: ReturnType<typeof endTrial> = { state: s };
  while (!isDone(s) && s.blocks.length === blocks) {
    const t = currentTrial(s)!;
    let hit = t.target;
    if (t.target && skip > 0) { skip--; hit = false; }
    if (!t.target && extra > 0) { extra--; hit = true; }
    if (hit) s = press(s, 400).state;
    r = endTrial(s, rng);
    s = r.state;
  }
  return r;
}

describe('buildBlock', () => {
  it('has 20 + N items and exactly 6 matches, never in the first N', () => {
    for (let n = 1; n <= 9; n++) {
      for (let seed = 0; seed < 20; seed++) {
        const trials = buildBlock(n, seeded(seed * 10 + n));
        expect(trials).toHaveLength(blockLength(n));
        expect(trials.filter((t) => t.target)).toHaveLength(TARGETS_PER_BLOCK);
        trials.forEach((t, i) => {
          expect(t.item).toBeGreaterThanOrEqual(0);
          expect(t.item).toBeLessThan(ITEM_COUNT);
          // A trial is a match exactly when its item equals the one N back: no accidental matches.
          expect(t.target).toBe(i >= n && trials[i - n].item === t.item);
        });
      }
    }
  });
});

describe('press and endTrial', () => {
  it('counts only the first press on a trial', () => {
    const s = createGame(normalizeSettings({ startN: 2 }), seeded(1));
    const first = press(s, 300);
    expect(first.outcome).toBe('false_alarm'); // the first N items can never match
    expect(first.state.pressRtMs).toBe(300);
    expect(press(first.state, 500).outcome).toBe('ignored');
  });
  it('classifies all four results', () => {
    expect(classify(true, true)).toBe('hit');
    expect(classify(true, false)).toBe('miss');
    expect(classify(false, true)).toBe('false_alarm');
    expect(classify(false, false)).toBe('correct_rejection');
  });
  it('records a hit with its reaction time and resets the press for the next trial', () => {
    let s = createGame(normalizeSettings({ startN: 1 }), seeded(4));
    while (!currentTrial(s)!.target) s = endTrial(s).state;
    s = press(s, 612.4).state;
    const r = endTrial(s);
    expect(r.record).toEqual({ result: 'hit', rtMs: 612 });
    expect(r.state.pressRtMs).toBeNull();
    expect(r.blockEnd).toBeUndefined();
  });
});

describe('adaptive level', () => {
  it('goes up at ≤ 2 errors, down at ≥ 6, and stays within 1–9', () => {
    expect(nextLevel(2, 0, true)).toBe(3);
    expect(nextLevel(2, 2, true)).toBe(3);
    expect(nextLevel(2, 3, true)).toBe(2);
    expect(nextLevel(2, 5, true)).toBe(2);
    expect(nextLevel(2, 6, true)).toBe(1);
    expect(nextLevel(1, 10, true)).toBe(1);
    expect(nextLevel(9, 0, true)).toBe(9);
    expect(nextLevel(3, 0, false)).toBe(3);
  });
  it('moves N between blocks and builds the next block at the new N', () => {
    let s = createGame(normalizeSettings({ startN: 2, blocks: 3 }), seeded(5));
    let r = playBlock(s);
    expect(r.blockEnd).toMatchObject({ nextN: 3, change: 'up' });
    expect(r.blockEnd!.result).toMatchObject({ n: 2, hits: 6, misses: 0, falseAlarms: 0, correctRejections: 16 });
    s = r.state;
    expect(s.n).toBe(3);
    expect(s.trials).toHaveLength(23);
    expect(s.records).toHaveLength(0);

    r = playBlock(s, { skipMatches: 4, extraPresses: 2 });
    expect(r.blockEnd).toMatchObject({ nextN: 2, change: 'down' });
    s = r.state;

    r = playBlock(s, { skipMatches: 3 });
    expect(r.blockEnd).toMatchObject({ nextN: 2, change: 'same' });
    expect(isDone(r.state)).toBe(true);
    expect(currentTrial(r.state)).toBeUndefined();
    expect(endTrial(r.state).trial).toBeUndefined();
    expect(press(r.state, 100).outcome).toBe('ignored');
  });
  it('keeps N fixed when adaptive is off', () => {
    let s = createGame(normalizeSettings({ startN: 4, blocks: 2, adaptive: false }), seeded(6));
    const r = playBlock(s);
    expect(r.blockEnd).toMatchObject({ nextN: 4, change: 'same' });
    s = r.state;
    expect(s.n).toBe(4);
  });
});

describe('summarize', () => {
  it('adds up blocks and weights hits and false alarms by N', () => {
    const b1 = blockResult(2, [
      { result: 'hit', rtMs: 400 },
      { result: 'hit', rtMs: 600 },
      { result: 'miss', rtMs: null },
      { result: 'correct_rejection', rtMs: null },
    ]);
    const b2 = blockResult(3, [
      { result: 'hit', rtMs: 800 },
      { result: 'false_alarm', rtMs: 300 },
      { result: 'correct_rejection', rtMs: null },
      { result: 'correct_rejection', rtMs: null },
    ]);
    expect(summarize([b1, b2])).toEqual({
      blocks: 2,
      hits: 3,
      misses: 1,
      falseAlarms: 1,
      correctRejections: 3,
      accuracy: 75,
      meanRtMs: 600,
      maxN: 3,
      meanN: 2.5,
      hitLevels: 2 * 2 + 3,
      falseAlarmLevels: 3,
    });
    expect(summarize([]).accuracy).toBe(0);
  });
});

describe('settings and labels', () => {
  it('normalizes bad input to valid settings', () => {
    expect(normalizeSettings({ startN: 12, blocks: 4, adaptive: 'yes', stimulus: 'sound', pace: 'ludicrous' })).toEqual({
      startN: 6,
      blocks: 3,
      adaptive: true,
      stimulus: 'position',
      pace: 'normal',
    });
    expect(normalizeSettings(null).startN).toBe(2);
    expect(describeSettings(normalizeSettings({ startN: 3, adaptive: false, stimulus: 'letter', pace: 'fast' }))).toBe(
      '3-back · 3 blocks · letters · fast',
    );
  });
  it('names letters and grid positions', () => {
    expect(itemLabel('letter', 0)).toBe('C');
    expect(itemLabel('position', 0)).toBe('top left');
    expect(itemLabel('position', 1)).toBe('top center');
    expect(itemLabel('position', 3)).toBe('middle left');
    expect(itemLabel('position', 7)).toBe('bottom right');
  });
});
