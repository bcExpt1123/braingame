import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  APERTURE,
  buildTrials,
  createCloud,
  createGame,
  currentTrial,
  currentViewMs,
  DIR_ANGLE,
  DIRS_4,
  DIRS_8,
  DOT_COUNT,
  DOT_SPEED,
  DOWN_FACTOR,
  isDone,
  levelOf,
  MAX_COHERENCE,
  MIN_COHERENCE,
  nextStair,
  pct,
  pointsFor,
  rerollTrial,
  START_COHERENCE,
  STEP_MS,
  stepCloud,
  summarize,
  threshold,
  timeout,
  UP_FACTOR,
  viewTimeFor,
  type Dir,
  type DriftDotsState,
} from './engine';
import { describeSettings, normalizeSettings } from './settings';

const settings = normalizeSettings({});
const wrongDir = (d: Dir): Dir => (d === 'up' ? 'down' : 'up');

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ directions: 4, viewMs: 1000, trials: 50 });
    expect(normalizeSettings({ directions: 8, viewMs: 500, trials: 80 })).toEqual({ directions: 8, viewMs: 500, trials: 80 });
    expect(normalizeSettings({ directions: 6, viewMs: 42, trials: 7 })).toEqual(settings);
    expect(describeSettings(normalizeSettings({ directions: 8, viewMs: 2000, trials: 30 }))).toBe('8 directions · 2000 ms · 30 trials');
  });
});

describe('trials', () => {
  it('balance the directions in random order', () => {
    const count = (ts: { dir: Dir }[], d: Dir) => ts.filter((t) => t.dir === d).length;
    const four = buildTrials(normalizeSettings({ directions: 4, trials: 80 }), seededRng(1));
    for (const d of DIRS_4) expect(count(four, d)).toBe(20);
    const eight = buildTrials(normalizeSettings({ directions: 8, trials: 80 }), seededRng(2));
    for (const d of DIRS_8) expect(count(eight, d)).toBe(10);
    expect(eight.slice(0, 8).map((t) => t.dir)).not.toEqual(DIRS_8);
    expect(new Set(eight.map((t) => t.seed)).size).toBe(80);
  });

  it('get a new cloud and fixation when replayed after a pause', () => {
    const s = createGame(settings, seededRng(3));
    const r = rerollTrial(s, seededRng(77));
    expect(r.trials[0].dir).toBe(s.trials[0].dir);
    expect(r.trials[0].seed).not.toBe(s.trials[0].seed);
    expect(r.trials[0].fixationMs).not.toBe(s.trials[0].fixationMs);
    expect(r.trials.slice(1)).toEqual(s.trials.slice(1));
  });
});

describe('cloud', () => {
  /** Mean step of all dots that didn't respawn, over many steps. */
  function drift(dir: Dir, coherence: number) {
    const cloud = createCloud(42);
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let k = 0; k < 120; k++) {
      const before = cloud.dots.map((d) => ({ ...d }));
      stepCloud(cloud, dir, coherence, DOT_SPEED);
      cloud.dots.forEach((d, i) => {
        const dx = d.x - before[i].x;
        const dy = d.y - before[i].y;
        if (Math.hypot(dx, dy) < 5) {
          sx += dx;
          sy += dy;
          n++;
        }
      });
    }
    return { x: sx / n, y: sy / n, n };
  }

  it('starts with every dot inside the circle', () => {
    const c = createCloud(1);
    expect(c.dots).toHaveLength(DOT_COUNT);
    for (const d of c.dots) expect(Math.hypot(d.x, d.y)).toBeLessThanOrEqual(APERTURE);
    expect(createCloud(1).dots).toEqual(c.dots);
  });

  it('drifts the way it should, by the share of dots moving together', () => {
    const step = (DOT_SPEED * STEP_MS) / 1000;
    for (const dir of DIRS_8) {
      const m = drift(dir, 0.5);
      const a = (DIR_ANGLE[dir] * Math.PI) / 180;
      const along = m.x * Math.cos(a) + m.y * Math.sin(a);
      const across = -m.x * Math.sin(a) + m.y * Math.cos(a);
      expect(along / step).toBeGreaterThan(0.4);
      expect(along / step).toBeLessThan(0.6);
      expect(Math.abs(across / step)).toBeLessThan(0.08);
    }
    // No coherence: no drift.
    const z = drift('right', 0);
    expect(Math.hypot(z.x, z.y) / step).toBeLessThan(0.06);
    // Full coherence: every surviving dot moves one step the same way.
    const f = drift('down', 1);
    expect(f.y / step).toBeCloseTo(1, 2);
    expect(f.x / step).toBeCloseTo(0, 2);
  });

  it('keeps every dot inside the circle as it moves', () => {
    const c = createCloud(5);
    for (let k = 0; k < 300; k++) {
      stepCloud(c, 'up-left', 1, DOT_SPEED * 3);
      for (const d of c.dots) expect(Math.hypot(d.x, d.y)).toBeLessThanOrEqual(APERTURE + 1e-9);
    }
  });
});

describe('staircase', () => {
  const fresh = { coherence: 0.5, streak: 0, lastMove: 0 as const, reversals: [] as number[] };

  it('goes down after two right answers in a row and up after a miss', () => {
    let s = nextStair(fresh, true);
    expect(s.coherence).toBe(0.5);
    s = nextStair(s, true);
    expect(s.coherence).toBe(0.5 * DOWN_FACTOR);
    expect(s.streak).toBe(0);
    s = nextStair(s, false);
    expect(s.coherence).toBe(Math.round(0.5 * DOWN_FACTOR * UP_FACTOR * 1000) / 1000);
    expect(s.reversals).toEqual([0.4]);
  });

  it('stays within limits', () => {
    expect(nextStair({ ...fresh, coherence: MIN_COHERENCE, streak: 1 }, true).coherence).toBe(MIN_COHERENCE);
    expect(nextStair({ ...fresh, coherence: MAX_COHERENCE }, false).coherence).toBe(MAX_COHERENCE);
  });

  it('records a reversal only when it turns around', () => {
    let s = nextStair({ ...fresh, lastMove: 1 }, false);
    expect(s.reversals).toEqual([]);
    s = nextStair({ ...s, streak: 1 }, true);
    expect(s.reversals).toEqual([0.625]);
  });

  it('takes the threshold from the later reversals', () => {
    expect(threshold({ coherence: 0.3, reversals: [] })).toBe(0.3);
    expect(threshold({ coherence: 0.3, reversals: [0.2, 0.1] })).toBe(0.141);
    // The first two are left out once there are more; then the last six.
    expect(threshold({ coherence: 0.3, reversals: [0.9, 0.9, 0.1, 0.1, 0.1] })).toBe(0.1);
    expect(threshold({ coherence: 0.3, reversals: [0.9, 0.9, 0.9, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1] })).toBe(0.1);
  });

  it('settles near a simulated player’s threshold', () => {
    // A player who always sees the drift at 12% or more and guesses (1 in 4) below that.
    const rng = seededRng(11);
    let s: DriftDotsState = createGame(normalizeSettings({ trials: 80 }), seededRng(6));
    while (!isDone(s)) {
      const t = currentTrial(s)!;
      const seen = s.coherence >= 0.12;
      s = answer(s, seen ? t.dir : DIRS_4[Math.floor(rng() * 4)], 600).state;
    }
    const th = threshold(s);
    expect(th).toBeGreaterThan(0.06);
    expect(th).toBeLessThan(0.2);
    expect(s.reversals.length).toBeGreaterThan(6);
  });
});

describe('levels', () => {
  it('shorten the viewing time at low coherence', () => {
    expect(levelOf(0.5)).toBe(1);
    expect(levelOf(0.2)).toBe(2);
    expect(levelOf(0.15)).toBe(2);
    expect(levelOf(0.1)).toBe(3);
    expect(viewTimeFor(1000, 0.5)).toBe(1000);
    expect(viewTimeFor(1000, 0.2)).toBe(850);
    expect(viewTimeFor(1000, 0.05)).toBe(700);
    expect(currentViewMs(createGame(normalizeSettings({ viewMs: 2000 }), seededRng(1)))).toBe(2000);
  });
});

describe('answers and summary', () => {
  it('records right, wrong and no answers', () => {
    let s = createGame(settings, seededRng(9));
    expect(s.coherence).toBe(START_COHERENCE);
    const t0 = currentTrial(s)!;
    let r = answer(s, t0.dir, 612.4);
    expect(r.record).toMatchObject({ result: 'correct', rtMs: 612, coherence: 0.5, viewMs: 1000, level: 1, answer: t0.dir });
    s = r.state;
    r = answer(s, wrongDir(currentTrial(s)!.dir), 500);
    expect(r.record.result).toBe('wrong');
    s = r.state;
    r = timeout(s);
    expect(r.record).toMatchObject({ result: 'timeout', rtMs: null, answer: null });
    s = r.state;
    const sum = summarize(s);
    expect(sum).toMatchObject({ correct: 1, wrong: 1, timeouts: 1, accuracy: 33, medianRtMs: 612, correctPoints: pointsFor(0.5), bestCoherence: 0.5 });
  });

  it('scores more for lower coherence', () => {
    expect(pointsFor(1)).toBe(10);
    expect(pointsFor(0.5)).toBe(35);
    expect(pointsFor(0.1)).toBe(55);
    expect(pointsFor(0.02)).toBe(59);
  });

  it('formats coherence as a percent', () => {
    expect(pct(0.5)).toBe('50%');
    expect(pct(0.125)).toBe('12.5%');
    expect(pct(0.0328)).toBe('3.3%');
  });

  it('finishes after the last trial and tracks the top level', () => {
    let s = createGame(normalizeSettings({ trials: 30 }), seededRng(1));
    let done = false;
    for (let i = 0; i < 30; i++) {
      const r = answer(s, currentTrial(s)!.dir, 500);
      s = r.state;
      done = r.done;
    }
    expect(done).toBe(true);
    expect(currentTrial(s)).toBeUndefined();
    expect(s.coherence).toBe(MIN_COHERENCE);
    expect(summarize(s).topLevel).toBe(3);
  });
});
