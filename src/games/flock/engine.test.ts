import { describe, expect, it } from 'vitest';
import { answer, buildTrials, createGame, currentTrial, dirsFor, flockText, isDone, OPPOSITE, summarize, timeout, type FlockState, type Trial } from './engine';
import { GAP_MAX_MS, GAP_MIN_MS, describeSettings, normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so trials are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const longestRun = (flags: boolean[]) => {
  let best = 0;
  let run = 0;
  flags.forEach((f, i) => {
    run = i > 0 && f === flags[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
};

describe('buildTrials', () => {
  it('has exactly the chosen share of mixed trials and no run of 5 of one kind', () => {
    for (const trials of [20, 40, 60]) {
      for (const incongruentPct of [30, 50, 70] as const) {
        for (let seed = 0; seed < 10; seed++) {
          const t = buildTrials(normalizeSettings({ trials, incongruentPct }), seeded(seed));
          expect(t).toHaveLength(trials);
          expect(t.filter((x) => !x.congruent)).toHaveLength(Math.round((trials * incongruentPct) / 100));
          expect(longestRun(t.map((x) => x.congruent))).toBeLessThan(5);
        }
      }
    }
  });
  it('points outer arrows the same way on matching trials and the opposite way with 2 directions', () => {
    for (const x of buildTrials(normalizeSettings({ trials: 60 }), seeded(1))) {
      expect(['left', 'right']).toContain(x.target);
      expect(x.flanker).toBe(x.congruent ? x.target : OPPOSITE[x.target]);
      expect(x.drift).toBeNull();
      expect(x.gapMs).toBeGreaterThanOrEqual(GAP_MIN_MS);
      expect(x.gapMs).toBeLessThanOrEqual(GAP_MAX_MS);
    }
  });
  it('uses all four directions, with mixed outer arrows pointing any other way, and drifts when moving', () => {
    const t = buildTrials(normalizeSettings({ trials: 60, directions: 4, motion: 'moving' }), seeded(2));
    expect(new Set(t.map((x) => x.target)).size).toBe(4);
    const mixed = t.filter((x) => !x.congruent);
    expect(mixed.every((x) => x.flanker !== x.target)).toBe(true);
    expect(mixed.some((x) => x.flanker !== OPPOSITE[x.target])).toBe(true);
    expect(t.every((x) => x.drift != null)).toBe(true);
  });
});

describe('answer and timeout', () => {
  it('scores the middle arrow, not the outer ones, and ends after the last trial', () => {
    let s = createGame(normalizeSettings({ trials: 20 }), seeded(3));
    const first = currentTrial(s)!;
    const right = answer(s, first.target, 412.6);
    expect(right.response).toEqual({ result: 'correct', answer: first.target, rtMs: 413 });
    s = right.state;
    const mixed = s.trials.findIndex((t, i) => i >= s.responses.length && !t.congruent);
    while (s.responses.length < mixed) s = answer(s, currentTrial(s)!.target, 500).state;
    const t = currentTrial(s)!;
    const fooled = answer(s, t.flanker, 300);
    expect(fooled.response?.result).toBe('wrong');
    s = timeout(fooled.state).state;
    expect(s.responses.at(-1)).toEqual({ result: 'miss', answer: null, rtMs: null });
    while (!isDone(s)) s = answer(s, currentTrial(s)!.target, 500).state;
    expect(answer(s, 'left', 1).done).toBe(true);
    expect(timeout(s).response).toBeUndefined();
  });
});

describe('summarize', () => {
  const trial = (congruent: boolean): Trial => ({ target: 'left', flanker: congruent ? 'left' : 'right', congruent, drift: null, gapMs: 500 });
  it('works out accuracy, median times and the cost of mixed trials', () => {
    const state: FlockState = {
      trials: [trial(true), trial(true), trial(true), trial(false), trial(false), trial(false)],
      responses: [
        { result: 'correct', answer: 'left', rtMs: 400 },
        { result: 'correct', answer: 'left', rtMs: 500 },
        { result: 'miss', answer: null, rtMs: null },
        { result: 'correct', answer: 'left', rtMs: 600 },
        { result: 'correct', answer: 'left', rtMs: 560 },
        { result: 'wrong', answer: 'right', rtMs: 300 },
      ],
    };
    expect(summarize(state)).toEqual({
      correct: 4,
      wrong: 1,
      misses: 1,
      accuracy: 67,
      medianRtMs: 530,
      meanRtMs: 515,
      congruentRtMs: 450,
      incongruentRtMs: 580,
      interferenceMs: 130,
      congruentAccuracy: 67,
      incongruentAccuracy: 67,
    });
  });
  it('reports no interference without right answers of both kinds', () => {
    expect(summarize({ trials: [trial(true)], responses: [{ result: 'correct', answer: 'left', rtMs: 400 }] }).interferenceMs).toBe(0);
  });
});

describe('settings and labels', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ trials: 7, incongruentPct: 90, motion: 'spin', directions: 3 })).toEqual({ trials: 40, incongruentPct: 50, motion: 'still', directions: 2 });
    expect(normalizeSettings({ trials: '60', incongruentPct: '70', motion: 'moving', directions: '4' })).toEqual({ trials: 60, incongruentPct: 70, motion: 'moving', directions: 4 });
    expect(describeSettings(normalizeSettings({}))).toBe('40 trials · 50% mixed · still · 2 directions');
  });
  it('draws the group as text with the middle arrow in the middle', () => {
    expect(flockText({ target: 'left', flanker: 'right' })).toBe('→→←→→');
    expect(flockText({ target: 'up', flanker: 'up' })).toBe('↑↑↑↑↑');
  });
  it('gives the same direction list every time', () => {
    expect(dirsFor(2)).toBe(dirsFor(2));
    expect(dirsFor(4)).toEqual(['left', 'right', 'up', 'down']);
  });
});
