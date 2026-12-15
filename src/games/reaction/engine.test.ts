import { describe, expect, it } from 'vitest';
import { buildTrials, createGame, currentTrial, falseStart, isDone, press, randomForeperiod, rerollForeperiod, summarize, timeout, type ReactionState } from './engine';
import { ANTICIPATION_MS, describeSettings, FOREPERIOD_MAX_MS, FOREPERIOD_MIN_MS, lightCount, normalizeSettings } from './settings';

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

describe('settings', () => {
  it('falls back to defaults and keeps valid values', () => {
    expect(normalizeSettings(null)).toEqual({ mode: 'simple', choices: 2, trials: 20 });
    expect(normalizeSettings({ mode: 'choice', choices: 4, trials: 40 })).toEqual({ mode: 'choice', choices: 4, trials: 40 });
    expect(normalizeSettings({ mode: 'x', choices: 7, trials: 13 })).toEqual({ mode: 'simple', choices: 2, trials: 20 });
  });
  it('has one light in simple mode, whatever the choice count', () => {
    expect(lightCount(normalizeSettings({ mode: 'simple', choices: 4 }))).toBe(1);
    expect(lightCount(normalizeSettings({ mode: 'choice', choices: 3 }))).toBe(3);
    expect(describeSettings(normalizeSettings({ mode: 'choice', choices: 3, trials: 10 }))).toBe('3 lights · 10 trials');
  });
});

describe('randomForeperiod', () => {
  it('stays between 1 and 4 s, including the extremes of the RNG', () => {
    expect(randomForeperiod(() => 0)).toBe(FOREPERIOD_MIN_MS);
    expect(randomForeperiod(() => 0.999999999)).toBe(FOREPERIOD_MAX_MS);
    const rng = seeded(3);
    const waits = Array.from({ length: 2000 }, () => randomForeperiod(rng));
    for (const w of waits) {
      expect(w).toBeGreaterThanOrEqual(FOREPERIOD_MIN_MS);
      expect(w).toBeLessThanOrEqual(FOREPERIOD_MAX_MS);
    }
    // Exponential extra with mean 1 s: about 63% of waits are under 2 s.
    const short = waits.filter((w) => w < 2000).length / waits.length;
    expect(short).toBeGreaterThan(0.55);
    expect(short).toBeLessThan(0.7);
  });
});

describe('buildTrials', () => {
  it('uses light 0 only in simple mode', () => {
    const t = buildTrials(normalizeSettings({ trials: 40 }), seeded(1));
    expect(t).toHaveLength(40);
    expect(new Set(t.map((x) => x.light))).toEqual(new Set([0]));
  });
  it('balances the lights to within one', () => {
    for (const [choices, trials] of [[2, 10], [3, 10], [3, 20], [4, 40], [4, 10]] as const) {
      for (let seed = 0; seed < 20; seed++) {
        const t = buildTrials(normalizeSettings({ mode: 'choice', choices, trials }), seeded(seed));
        const counts = Array.from({ length: choices }, (_, l) => t.filter((x) => x.light === l).length);
        expect(counts.reduce((a, b) => a + b)).toBe(trials);
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('a round', () => {
  const choice = normalizeSettings({ mode: 'choice', choices: 4, trials: 10 });
  const start = (): ReactionState => createGame(choice, seeded(7));

  it('scores a right press as a hit and a wrong one as wrong', () => {
    let s = start();
    const light = currentTrial(s)!.light;
    const r = press(s, light, 312.4);
    expect(r.kind).toBe('response');
    if (r.kind !== 'response') return;
    expect(r.response).toEqual({ result: 'hit', rtMs: 312, pressed: light });
    s = r.state;
    const other = (currentTrial(s)!.light + 1) % 4;
    const w = press(s, other, 400);
    expect(w.kind === 'response' && w.response.result).toBe('wrong');
  });
  it('treats a press under 100 ms as a false start and replays the trial with a new wait', () => {
    const s = start();
    const before = currentTrial(s)!;
    const r = press(s, before.light, ANTICIPATION_MS - 1, () => 0.5);
    expect(r.kind).toBe('false_start');
    expect(r.state.responses).toHaveLength(0);
    expect(r.state.falseStarts).toBe(1);
    expect(currentTrial(r.state)!.light).toBe(before.light);
    expect(press(s, before.light, ANTICIPATION_MS).kind).toBe('response');
  });
  it('counts presses in the dark as false starts without using up the trial', () => {
    let s = start();
    s = falseStart(falseStart(s));
    expect(s.falseStarts).toBe(2);
    expect(s.responses).toHaveLength(0);
  });
  it('rerolls only the current wait', () => {
    const s = start();
    const r = rerollForeperiod(s, () => 0);
    expect(r.trials[0].foreperiodMs).toBe(FOREPERIOD_MIN_MS);
    expect(r.trials.slice(1)).toEqual(s.trials.slice(1));
    expect(r.trials[0].light).toBe(s.trials[0].light);
  });
  it('times out as a miss and ends after the last trial', () => {
    let s = start();
    for (let i = 0; i < 9; i++) {
      const r = timeout(s);
      expect(r.done).toBe(false);
      s = r.state;
    }
    const last = timeout(s);
    expect(last.done).toBe(true);
    expect(isDone(last.state)).toBe(true);
    expect(timeout(last.state).response).toBeUndefined();
    expect(falseStart(last.state)).toBe(last.state);
  });
});

describe('summarize', () => {
  it('reports median, best, mean and spread of hits only', () => {
    const s = summarize({
      falseStarts: 2,
      responses: [
        { result: 'hit', rtMs: 200, pressed: 0 },
        { result: 'hit', rtMs: 300, pressed: 0 },
        { result: 'hit', rtMs: 250, pressed: 0 },
        { result: 'wrong', rtMs: 150, pressed: 1 },
        { result: 'miss', rtMs: null, pressed: null },
      ],
    });
    expect(s).toEqual({ hits: 3, wrong: 1, misses: 1, falseStarts: 2, accuracy: 60, medianRtMs: 250, meanRtMs: 250, bestRtMs: 200, spreadMs: 50 });
  });
  it('is all zeros with no hits', () => {
    expect(summarize({ falseStarts: 0, responses: [] })).toMatchObject({ hits: 0, accuracy: 0, medianRtMs: 0, bestRtMs: 0, spreadMs: 0 });
  });
});
