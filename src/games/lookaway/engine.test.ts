import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  arrowSide,
  buildTrials,
  createGame,
  currentTrial,
  DIRS,
  FIXATION_MIN_MS,
  FIXATION_SPREAD_MS,
  HIT_FACTOR,
  isDone,
  MAX_DISPLAY_MS,
  MIN_DISPLAY_MS,
  MISS_FACTOR,
  nextDisplay,
  pointsFor,
  rerollFixation,
  summarize,
  timeout,
  type Dir,
  type LookAwayState,
} from './engine';
import { describeSettings, normalizeSettings, rulesOf } from './settings';

const settings = normalizeSettings({});
const wrongDir = (d: Dir): Dir => (d === 'up' ? 'down' : 'up');

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ mode: 'away', startDisplayMs: 300, trials: 20 });
    expect(normalizeSettings({ mode: 'mixed', startDisplayMs: 150, trials: 60 })).toEqual({ mode: 'mixed', startDisplayMs: 150, trials: 60 });
    expect(normalizeSettings({ mode: 'sideways', startDisplayMs: 42, trials: 7 })).toEqual(settings);
    expect(describeSettings(normalizeSettings({ mode: 'toward', startDisplayMs: 500, trials: 40 }))).toBe('toward · from 500 ms · 40 trials');
    expect(rulesOf('mixed')).toEqual(['toward', 'away']);
    expect(rulesOf('away')).toEqual(['away']);
  });
});

describe('trials', () => {
  it('put the arrow on the cue side for toward and the other side for away', () => {
    expect(arrowSide({ rule: 'toward', cueSide: 'left' })).toBe('left');
    expect(arrowSide({ rule: 'toward', cueSide: 'right' })).toBe('right');
    expect(arrowSide({ rule: 'away', cueSide: 'left' })).toBe('right');
    expect(arrowSide({ rule: 'away', cueSide: 'right' })).toBe('left');
  });

  it('balance rules, cue sides and directions, with random fixations', () => {
    const ts = buildTrials(normalizeSettings({ mode: 'mixed', trials: 40 }), seededRng(1));
    expect(ts).toHaveLength(40);
    const count = <T,>(xs: T[], v: T) => xs.filter((x) => x === v).length;
    expect(count(ts.map((t) => t.rule), 'toward')).toBe(20);
    expect(count(ts.map((t) => t.cueSide), 'left')).toBe(20);
    for (const d of DIRS) expect(count(ts.map((t) => t.dir), d)).toBe(10);
    for (const t of ts) {
      expect(t.fixationMs).toBeGreaterThanOrEqual(FIXATION_MIN_MS);
      expect(t.fixationMs).toBeLessThanOrEqual(FIXATION_MIN_MS + FIXATION_SPREAD_MS);
    }
    expect(new Set(ts.map((t) => t.fixationMs)).size).toBeGreaterThan(30);
    // Shuffled, not in blocks.
    expect(ts.slice(0, 10).map((t) => t.rule)).not.toEqual(Array(10).fill(ts[0].rule));
    // Single-rule modes use only their rule.
    expect(buildTrials(normalizeSettings({ mode: 'toward' }), seededRng(2)).every((t) => t.rule === 'toward')).toBe(true);
    expect(buildTrials(normalizeSettings({ mode: 'away' }), seededRng(2)).every((t) => t.rule === 'away')).toBe(true);
  });

  it('get a new fixation time when replayed after a pause', () => {
    const s = createGame(settings, seededRng(3));
    const r = rerollFixation(s, seededRng(77));
    expect(r.trials[0].fixationMs).not.toBe(s.trials[0].fixationMs);
    expect({ ...r.trials[0], fixationMs: 0 }).toEqual({ ...s.trials[0], fixationMs: 0 });
    expect(r.trials.slice(1)).toEqual(s.trials.slice(1));
  });
});

describe('display time', () => {
  it('gets shorter after right answers and longer after misses, within limits', () => {
    expect(nextDisplay(300, true)).toBe(Math.round(300 * HIT_FACTOR));
    expect(nextDisplay(300, false)).toBe(Math.round(300 * MISS_FACTOR));
    expect(nextDisplay(MIN_DISPLAY_MS, true)).toBe(MIN_DISPLAY_MS);
    expect(nextDisplay(MAX_DISPLAY_MS, false)).toBe(MAX_DISPLAY_MS);
  });

  it('adapts separately for toward and away', () => {
    let s = createGame(normalizeSettings({ mode: 'mixed', trials: 20, startDisplayMs: 300 }), seededRng(5));
    while (!isDone(s)) {
      const t = currentTrial(s)!;
      // Always right on toward, always wrong on away.
      s = (t.rule === 'toward' ? answer(s, t.dir, 400) : answer(s, wrongDir(t.dir), 600)).state;
    }
    expect(s.display.toward).toBeLessThan(300);
    expect(s.display.away).toBeGreaterThan(300);
    expect(s.display.away).toBe(MAX_DISPLAY_MS);
    // Each record keeps the display time it was shown at.
    const towardTimes = s.records.filter((r) => r.rule === 'toward').map((r) => r.displayMs);
    for (let i = 1; i < towardTimes.length; i++) expect(towardTimes[i]).toBe(nextDisplay(towardTimes[i - 1], true));
  });

  it('settles near the shortest time you can still read', () => {
    // A simulated player who reads every arrow shown for 80 ms or more and guesses below that.
    const rng = seededRng(11);
    let s = createGame(normalizeSettings({ trials: 60, startDisplayMs: 500 }), seededRng(6));
    while (!isDone(s)) {
      const t = currentTrial(s)!;
      const seen = s.display[t.rule] >= 80;
      const guess = DIRS[Math.floor(rng() * 4)];
      s = answer(s, seen ? t.dir : guess, 450).state;
    }
    expect(s.display.away).toBeGreaterThanOrEqual(50);
    expect(s.display.away).toBeLessThanOrEqual(160);
  });
});

describe('answers and summary', () => {
  it('records right, wrong and no answers with their times', () => {
    let s: LookAwayState = createGame(normalizeSettings({ mode: 'mixed', trials: 20 }), seededRng(9));
    const t0 = currentTrial(s)!;
    let r = answer(s, t0.dir, 412.6);
    expect(r.record).toMatchObject({ result: 'correct', rtMs: 413, displayMs: 300, answer: t0.dir, rule: t0.rule });
    s = r.state;
    const t1 = currentTrial(s)!;
    r = answer(s, wrongDir(t1.dir), 380);
    expect(r.record.result).toBe('wrong');
    s = r.state;
    r = timeout(s);
    expect(r.record).toMatchObject({ result: 'timeout', rtMs: null, answer: null });
    s = r.state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 1, wrong: 1, timeouts: 1, accuracy: 33, medianRtMs: 413, correctPoints: pointsFor(300) });
    expect(sum.toward).not.toBeNull();
    expect(sum.away).not.toBeNull();
  });

  it('reports per rule, and only the rules in play', () => {
    let s = createGame(normalizeSettings({ mode: 'away', trials: 20 }), seededRng(4));
    const rts = [300, 500, 400, 700, 600];
    for (const rt of rts) s = answer(s, currentTrial(s)!.dir, rt).state;
    const sum = summarize(s);
    expect(sum.toward).toBeNull();
    expect(sum.away).toMatchObject({ trials: 5, correct: 5, accuracy: 100, medianRtMs: 500, finalDisplayMs: s.display.away });
    expect(sum.away!.bestDisplayMs).toBe(Math.min(...s.records.map((r) => r.displayMs)));
    expect(sum.medianRtMs).toBe(500);
  });

  it('scores more for shorter display times, capped', () => {
    expect(pointsFor(500)).toBe(14);
    expect(pointsFor(300)).toBe(17);
    expect(pointsFor(100)).toBe(30);
    expect(pointsFor(40)).toBe(60);
    expect(pointsFor(33)).toBe(60);
    for (let ms = 34; ms <= 1000; ms++) expect(pointsFor(ms)).toBeLessThanOrEqual(pointsFor(ms - 1));
  });

  it('finishes after the last trial', () => {
    let s = createGame(normalizeSettings({ trials: 20 }), seededRng(1));
    let done = false;
    for (let i = 0; i < 20; i++) {
      const r = timeout(s);
      s = r.state;
      done = r.done;
    }
    expect(done).toBe(true);
    expect(currentTrial(s)).toBeUndefined();
    expect(s.display.away).toBe(MAX_DISPLAY_MS);
  });
});
