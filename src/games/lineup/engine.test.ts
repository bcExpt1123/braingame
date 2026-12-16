import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  buildTrials,
  createGame,
  currentTrial,
  DOWN_FACTOR,
  GAPS,
  isDone,
  JITTER_PX,
  MAX_OFFSET,
  MIN_OFFSET,
  nextStair,
  px,
  READY_MIN_MS,
  READY_SPREAD_MS,
  rerollTrial,
  START_OFFSET,
  summarize,
  threshold,
  timeout,
  UP_FACTOR,
  type LineUpState,
  type Side,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

const settings = normalizeSettings({});
const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ displayMs: 0, trials: 60 });
    expect(normalizeSettings({ displayMs: 200, trials: 80 })).toEqual({ displayMs: 200, trials: 80 });
    expect(normalizeSettings({ displayMs: 300, trials: 7 })).toEqual(settings);
    expect(describeSettings(settings)).toBe('unlimited · 60 trials');
    expect(describeSettings(normalizeSettings({ displayMs: 500, trials: 40 }))).toBe('500 ms · 40 trials');
  });
});

describe('trials', () => {
  it('balance sides and gaps, with random sub-pixel positions and waits', () => {
    const ts = buildTrials(normalizeSettings({ trials: 80 }), seededRng(1));
    expect(ts).toHaveLength(80);
    expect(ts.filter((t) => t.side === 'left')).toHaveLength(40);
    for (const g of GAPS) expect(ts.filter((t) => t.gap === g)).toHaveLength(20);
    for (const t of ts) {
      expect(Math.abs(t.jitter)).toBeLessThanOrEqual(JITTER_PX);
      expect(t.readyMs).toBeGreaterThanOrEqual(READY_MIN_MS);
      expect(t.readyMs).toBeLessThanOrEqual(READY_MIN_MS + READY_SPREAD_MS);
    }
    // Positions land on all kinds of sub-pixel phases, not on whole pixels.
    expect(new Set(ts.map((t) => Math.floor((t.jitter - Math.floor(t.jitter)) * 4))).size).toBe(4);
    expect(ts.slice(0, 10).map((t) => t.side)).not.toEqual(Array(10).fill(ts[0].side));
  });

  it('get a new position and wait when replayed after a pause', () => {
    const s = createGame(settings, seededRng(3));
    const r = rerollTrial(s, seededRng(77));
    expect(r.trials[0].side).toBe(s.trials[0].side);
    expect(r.trials[0].gap).toBe(s.trials[0].gap);
    expect(r.trials[0].jitter).not.toBe(s.trials[0].jitter);
    expect(r.trials.slice(1)).toEqual(s.trials.slice(1));
  });
});

describe('staircase', () => {
  const fresh = { offset: 4, streak: 0, lastMove: 0 as const, reversals: [] as number[] };

  it('shrinks after three right answers in a row and grows after a miss', () => {
    let s = nextStair(fresh, true);
    s = nextStair(s, true);
    expect(s.offset).toBe(4);
    s = nextStair(s, true);
    expect(s.offset).toBe(4 * DOWN_FACTOR);
    expect(s.streak).toBe(0);
    s = nextStair(s, false);
    expect(s.offset).toBe(4 * DOWN_FACTOR * UP_FACTOR);
    expect(s.reversals).toEqual([3.2]);
  });

  it('a miss resets the run of right answers', () => {
    let s = nextStair(fresh, true);
    s = nextStair(s, true);
    s = nextStair(s, false);
    s = nextStair(s, true);
    s = nextStair(s, true);
    expect(s.offset).toBe(5);
  });

  it('stays within limits', () => {
    expect(nextStair({ ...fresh, offset: MIN_OFFSET, streak: 2 }, true).offset).toBe(MIN_OFFSET);
    expect(nextStair({ ...fresh, offset: MAX_OFFSET }, false).offset).toBe(MAX_OFFSET);
  });

  it('takes the threshold from the later reversals', () => {
    expect(threshold({ offset: 2, reversals: [] })).toBe(2);
    expect(threshold({ offset: 2, reversals: [1, 0.25] })).toBe(0.5);
    expect(threshold({ offset: 2, reversals: [8, 8, 0.5, 0.5, 0.5] })).toBe(0.5);
  });

  it('settles near a simulated player’s threshold, below one pixel', () => {
    // A player who always sees shifts of 0.4 px or more and guesses below that.
    const rng = seededRng(11);
    let s: LineUpState = createGame(normalizeSettings({ trials: 80 }), seededRng(6));
    while (!isDone(s)) {
      const t = currentTrial(s)!;
      const seen = s.offset >= 0.4;
      s = answer(s, seen || rng() < 0.5 ? t.side : other(t.side), 700).state;
    }
    const th = threshold(s);
    expect(th).toBeGreaterThan(0.25);
    expect(th).toBeLessThan(0.65);
    expect(s.reversals.length).toBeGreaterThan(5);
  });
});

describe('answers and summary', () => {
  it('records right, wrong and no answers', () => {
    let s = createGame(settings, seededRng(9));
    expect(s.offset).toBe(START_OFFSET);
    const t0 = currentTrial(s)!;
    let r = answer(s, t0.side, 812.4);
    expect(r.record).toMatchObject({ result: 'correct', rtMs: 812, offset: 4, gap: t0.gap, answer: t0.side });
    s = r.state;
    r = answer(s, other(currentTrial(s)!.side), 500);
    expect(r.record.result).toBe('wrong');
    s = r.state;
    r = timeout(s);
    expect(r.record).toMatchObject({ result: 'timeout', rtMs: null, answer: null });
    s = r.state;
    expect(summarize(s)).toMatchObject({ correct: 1, wrong: 1, timeouts: 1, accuracy: 33, medianRtMs: 812, bestOffset: 4 });
  });

  it('formats shifts', () => {
    expect(px(4)).toBe('4 px');
    expect(px(1.234)).toBe('1.2 px');
    expect(px(0.125)).toBe('0.13 px');
    expect(px(0.05)).toBe('0.05 px');
  });

  it('finishes after the last trial', () => {
    let s = createGame(normalizeSettings({ trials: 40 }), seededRng(1));
    let done = false;
    for (let i = 0; i < 40; i++) {
      const r = answer(s, currentTrial(s)!.side, 500);
      s = r.state;
      done = r.done;
    }
    expect(done).toBe(true);
    expect(currentTrial(s)).toBeUndefined();
    expect(s.offset).toBeLessThan(0.3);
    expect(summarize(s).accuracy).toBe(100);
  });
});
