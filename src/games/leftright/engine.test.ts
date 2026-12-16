import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { ANGLE_STEPS, answer, balanced, buildTrials, createGame, currentTrial, isDone, shortestAngle, summarize, type Answer } from './engine';
import { normalizeSettings } from './settings';

const count = <T,>(items: readonly T[]) => {
  const m = new Map<T, number>();
  for (const x of items) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
};

describe('balanced', () => {
  it('uses every item ⌊n/k⌋ or ⌈n/k⌉ times', () => {
    const rng = seededRng(3);
    for (const n of [4, 7, 16, 25]) {
      const c = count(balanced(['a', 'b', 'c', 'd', 'e'], n, rng));
      for (const v of c.values()) expect(v === Math.floor(n / 5) || v === Math.ceil(n / 5)).toBe(true);
      expect([...c.values()].reduce((a, b) => a + b, 0)).toBe(n);
    }
  });
});

describe('buildTrials', () => {
  it('is half left, half right, with shapes and angles spread evenly', () => {
    const rng = seededRng(1);
    for (const trials of [16, 24, 40]) {
      for (const angles of ['right', 'any'] as const) {
        const t = buildTrials(normalizeSettings({ trials, angles }), rng);
        expect(t).toHaveLength(trials);
        expect(t.filter((x) => x.side === 'left')).toHaveLength(trials / 2);
        for (const v of count(t.map((x) => x.shape)).values()) expect(v).toBeGreaterThanOrEqual(Math.floor(trials / 4));
        for (const x of t) expect(ANGLE_STEPS[angles]).toContain(x.angle);
        const a = count(t.map((x) => x.angle));
        const steps = ANGLE_STEPS[angles].length;
        for (const v of a.values()) expect(v).toBeLessThanOrEqual(Math.ceil(trials / steps));
      }
    }
  });
  it('only uses the picked shapes', () => {
    const t = buildTrials(normalizeSettings({ shapes: ['car', 'foot'] }), seededRng(2));
    expect(new Set(t.map((x) => x.shape))).toEqual(new Set(['car', 'foot']));
  });
  it('rarely shows the same shape at the same angle twice in a row', () => {
    const rng = seededRng(5);
    let repeats = 0;
    for (let i = 0; i < 50; i++) {
      const t = buildTrials(normalizeSettings({ trials: 40, angles: 'right', shapes: ['hand'] }), rng);
      for (let j = 1; j < t.length; j++) if (t[j].angle === t[j - 1].angle) repeats++;
    }
    // Without the fix-up pass a quarter of neighbors (≈ 487 of 1950) would repeat.
    expect(repeats).toBeLessThan(40);
  });
});

describe('answer', () => {
  it('scores each trial once and finishes after the last', () => {
    let s = createGame(normalizeSettings({ trials: 16 }), seededRng(9));
    let right = 0;
    for (let i = 0; i < 16; i++) {
      const t = currentTrial(s)!;
      const pick = i % 3 === 0 ? (t.side === 'left' ? 'right' : 'left') : t.side;
      const r = answer(s, pick, 900);
      expect(r.answer!.correct).toBe(pick === t.side);
      if (pick === t.side) right++;
      expect(r.outcome).toBe(i === 15 ? 'done' : pick === t.side ? 'correct' : 'wrong');
      s = r.state;
    }
    expect(isDone(s)).toBe(true);
    expect(answer(s, 'left', 100).outcome).toBe('ignored');
    expect(summarize(s.answers).correct).toBe(right);
  });
  it('ignores bad input and clamps negative times', () => {
    const s = createGame(normalizeSettings({}), seededRng(1));
    expect(answer(s, 'up' as never, 10).outcome).toBe('ignored');
    expect(answer(s, 'left', -5).answer!.rtMs).toBe(0);
  });
});

describe('shortestAngle', () => {
  it('folds turns into 0–180°', () => {
    expect([0, 30, 180, 210, 330, 360, -90].map(shortestAngle)).toEqual([0, 30, 180, 150, 30, 0, 90]);
  });
});

describe('summarize', () => {
  const a = (shape: Answer['shape'], correct: boolean, angle: number, rtMs: number): Answer => ({
    shape, choice: 'left', side: correct ? 'left' : 'right', correct, angle, rtMs,
  });
  it('reports accuracy, times by angle and accuracy per shape', () => {
    const s = summarize([a('hand', true, 0, 600), a('hand', false, 90, 2000), a('car', true, 180, 1400), a('car', true, 0, 800)]);
    expect(s).toEqual({
      answered: 4,
      correct: 3,
      errors: 1,
      accuracy: 75,
      meanRtMs: 933,
      uprightRtMs: 700,
      upsideDownRtMs: 1400,
      byShape: { hand: 50, car: 100 },
    });
  });
  it('handles no answers', () => {
    expect(summarize([])).toMatchObject({ accuracy: 0, meanRtMs: 0, uprightRtMs: null, upsideDownRtMs: null });
  });
});
