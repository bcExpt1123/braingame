import { describe, expect, it } from 'vitest';
import { buildTrials, createGame, currentTrial, earlyTap, goStimulus, isDone, NOGO_SHAPES, stimulusName, summarize, tap, timeout, type GoNoGoState } from './engine';
import { describeSettings, GAP_MAX_MS, GAP_MIN_MS, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so trial lists are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('buildTrials', () => {
  it('has the exact go share, starts with go and never has 4 no-go trials in a row', () => {
    for (const [trials, goPct, go] of [[20, 70, 14], [40, 80, 32], [60, 70, 42]] as const) {
      for (let seed = 0; seed < 30; seed++) {
        const list = buildTrials(normalizeSettings({ trials, goPct }), seeded(seed));
        expect(list).toHaveLength(trials);
        expect(list.filter((t) => t.go)).toHaveLength(go);
        expect(list[0].go).toBe(true);
        const s = list.map((t) => (t.go ? 'g' : 'n')).join('');
        expect(s).not.toContain('nnnn');
        for (const t of list) {
          expect(t.gapMs).toBeGreaterThanOrEqual(GAP_MIN_MS);
          expect(t.gapMs).toBeLessThanOrEqual(GAP_MAX_MS);
        }
      }
    }
  });
  it('uses green/red circles for colors and star vs other shapes for shapes', () => {
    const colors = buildTrials(normalizeSettings({ set: 'colors' }), seeded(1));
    for (const t of colors) expect(t).toMatchObject(t.go ? { shape: 'circle', color: 'green' } : { shape: 'circle', color: 'red' });
    const shapes = buildTrials(normalizeSettings({ set: 'shapes', trials: 60 }), seeded(2));
    for (const t of shapes) {
      expect(t.color).toBe('accent');
      if (t.go) expect(t.shape).toBe('star');
      else expect(NOGO_SHAPES).toContain(t.shape);
    }
    expect(new Set(shapes.filter((t) => !t.go).map((t) => t.shape)).size).toBeGreaterThan(1);
  });
});

describe('tap and timeout', () => {
  /** Plays the whole round: taps go trials (and the first `falseAlarms` no-go trials), skips the first `misses` go trials. */
  function play(s: GoNoGoState, misses = 0, falseAlarms = 0) {
    while (!isDone(s)) {
      const t = currentTrial(s)!;
      if (t.go && misses > 0) { misses--; s = timeout(s).state; continue; }
      if (!t.go && falseAlarms > 0) { falseAlarms--; s = tap(s, 250).state; continue; }
      s = t.go ? tap(s, 400).state : timeout(s).state;
    }
    return s;
  }
  it('classifies all four results and reports the end', () => {
    let s = createGame(normalizeSettings({ trials: 20, goPct: 70 }), seeded(3));
    const hit = tap(s, 412.6);
    expect(hit.response).toEqual({ result: 'hit', rtMs: 413 });
    expect(hit.done).toBe(false);
    s = play(s, 2, 1);
    const sum = summarize(s);
    expect(sum).toMatchObject({ hits: 12, misses: 2, falseAlarms: 1, correctRejections: 5, goAccuracy: 86, inhibition: 83 });
    expect(tap(s, 100).response).toBeUndefined();
    expect(timeout(s).done).toBe(true);
  });
  it('counts early taps without using up a trial', () => {
    const s = createGame(normalizeSettings({}), seeded(4));
    const e = earlyTap(earlyTap(s));
    expect(e.early).toBe(2);
    expect(e.responses).toHaveLength(0);
    expect(summarize(e).early).toBe(2);
  });
});

describe('summarize', () => {
  it('uses the shared reaction-time stats for hits only', () => {
    const s = summarize({
      early: 0,
      responses: [
        { result: 'hit', rtMs: 300 },
        { result: 'hit', rtMs: 500 },
        { result: 'hit', rtMs: 700 },
        { result: 'hit', rtMs: 340 },
        { result: 'false_alarm', rtMs: 150 },
        { result: 'correct_rejection', rtMs: null },
      ],
    });
    expect(s.meanRtMs).toBe(460);
    expect(s.medianRtMs).toBe(420);
    expect(s.inhibition).toBe(50);
    expect(summarize({ early: 0, responses: [] })).toMatchObject({ goAccuracy: 0, inhibition: 0, meanRtMs: 0, medianRtMs: 0 });
  });
});

describe('settings and names', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ trials: 33, goPct: 95, set: 'sounds', speed: 'instant' })).toEqual({ trials: 40, goPct: 70, set: 'colors', speed: 'normal' });
    expect(describeSettings(normalizeSettings({ set: 'shapes', goPct: 80, speed: 'fast' }))).toBe('40 trials · 80% go · shapes · fast');
  });
  it('names stimuli for the log', () => {
    expect(stimulusName(goStimulus('colors'))).toBe('green circle');
    expect(stimulusName(goStimulus('shapes'))).toBe('star');
    expect(stimulusName({ shape: 'circle', color: 'red' })).toBe('red circle');
  });
});
