import { describe, expect, it } from 'vitest';
import {
  ANGLE_STEPS,
  answer,
  buildTrials,
  createGame,
  currentTrial,
  growShape,
  isChiral,
  isDone,
  makeShape,
  mirror,
  normalize,
  sameUpToRotation,
  shortestAngle,
  summarize,
  type Answer,
  type Cell,
} from './engine';
import { normalizeSettings } from './settings';

/** Deterministic RNG (mulberry32) so shapes are reproducible. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const connected = (cells: readonly Cell[]) => {
  const keys = new Set(cells.map(([x, y]) => `${x},${y}`));
  const seen = new Set([`${cells[0][0]},${cells[0][1]}`]);
  const stack = [cells[0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (keys.has(k) && !seen.has(k)) {
        seen.add(k);
        stack.push([x + dx, y + dy]);
      }
    }
  }
  return seen.size === cells.length;
};

// Shapes drawn as rows of text: # is a square.
const shape = (...rows: string[]): Cell[] =>
  rows.flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '#' ? [[x, y] as const] : [])));

describe('shapes', () => {
  it('grows connected shapes of the requested size without overlaps', () => {
    const rng = seeded(1);
    for (let size = 5; size <= 8; size++) {
      for (let i = 0; i < 50; i++) {
        const s = growShape(size, rng);
        expect(s).toHaveLength(size);
        expect(new Set(s.map((c) => c.join())).size).toBe(size);
        expect(connected(s)).toBe(true);
        expect(Math.min(...s.map((c) => c[0]))).toBe(0);
        expect(Math.min(...s.map((c) => c[1]))).toBe(0);
      }
    }
  });
  it('tells chiral shapes from symmetric ones', () => {
    expect(isChiral(shape('##.', '.##'))).toBe(true); // S/Z
    expect(isChiral(shape('#..', '###'))).toBe(true); // L/J
    expect(isChiral(shape('###', '.#.'))).toBe(false); // T: mirror axis
    expect(isChiral(shape('#..', '##.', '.##'))).toBe(false); // W: diagonal mirror axis
    expect(isChiral(shape('####'))).toBe(false);
  });
  it('knows a rotation from a mirror image', () => {
    const l = shape('#..', '###');
    const turned = normalize(l.map(([x, y]) => [-y, x] as const));
    expect(sameUpToRotation(l, turned)).toBe(true);
    expect(sameUpToRotation(l, mirror(l))).toBe(false);
  });
  it('only ever makes chiral shapes, and never repeats the previous one', () => {
    const rng = seeded(2);
    let prev = makeShape(5, undefined, rng);
    for (let i = 0; i < 100; i++) {
      const s = makeShape(5, prev, rng);
      expect(isChiral(s)).toBe(true);
      expect(sameUpToRotation(s, prev) || sameUpToRotation(s, mirror(prev))).toBe(false);
      prev = s;
    }
  });
});

describe('shortestAngle', () => {
  it('folds any turn into 0–180°', () => {
    expect(shortestAngle(90)).toBe(90);
    expect(shortestAngle(270)).toBe(90);
    expect(shortestAngle(180)).toBe(180);
    expect(shortestAngle(330)).toBe(30);
    expect(shortestAngle(-60)).toBe(60);
    expect(shortestAngle(720)).toBe(0);
  });
});

describe('buildTrials', () => {
  it('has exactly half mirror images and uses only the allowed turns', () => {
    for (const angles of ['right', 'any'] as const) {
      const s = normalizeSettings({ trials: 20, cells: 7, angles });
      const trials = buildTrials(s, seeded(3));
      expect(trials).toHaveLength(20);
      expect(trials.filter((t) => t.mirrored)).toHaveLength(10);
      for (const t of trials) {
        expect(ANGLE_STEPS[angles]).toContain(t.angle);
        expect([0, ...ANGLE_STEPS[angles]]).toContain(t.baseAngle);
        expect(t.cells).toHaveLength(7);
        expect(isChiral(t.cells)).toBe(true);
      }
    }
  });
  it('never shows an unturned pair', () => {
    const trials = buildTrials(normalizeSettings({ trials: 32 }), seeded(4));
    expect(trials.every((t) => shortestAngle(t.angle) > 0)).toBe(true);
  });
});

describe('answer', () => {
  it('scores same/mirror answers and finishes after the last trial', () => {
    let s = createGame(normalizeSettings({ trials: 12 }), seeded(5));
    const right = (mirrored: boolean) => (mirrored ? 'mirror' : 'same');
    const first = currentTrial(s)!;
    const wrong = answer(s, first.mirrored ? 'same' : 'mirror', 1500.4);
    expect(wrong.outcome).toBe('wrong');
    expect(wrong.answer).toMatchObject({ correct: false, rtMs: 1500, angle: shortestAngle(first.angle) });
    s = wrong.state;
    while (!isDone(s)) {
      const r = answer(s, right(currentTrial(s)!.mirrored), 1000);
      expect(r.answer?.correct).toBe(true);
      expect(r.outcome).toBe(isDone(r.state) ? 'done' : 'correct');
      s = r.state;
    }
    expect(s.answers).toHaveLength(12);
    expect(answer(s, 'same', 100).outcome).toBe('ignored');
  });
  it('ignores an unknown choice', () => {
    const s = createGame(normalizeSettings({}), seeded(6));
    expect(answer(s, 'maybe' as never, 100).outcome).toBe('ignored');
  });
});

describe('summarize', () => {
  const a = (correct: boolean, angle: number, rtMs: number): Answer => ({ choice: 'same', correct, mirrored: false, angle, rtMs });
  it('counts accuracy, mean time and the extra time per 90° of turn', () => {
    const answers = [a(true, 0, 1000), a(true, 90, 1600), a(true, 180, 2200), a(false, 90, 400)];
    expect(summarize(answers)).toEqual({ answered: 4, correct: 3, errors: 1, accuracy: 75, meanRtMs: 1600, msPer90: 600 });
  });
  it('has no slope when every angle is the same, and handles an empty round', () => {
    expect(summarize([a(true, 90, 1000), a(true, 90, 1200)]).msPer90).toBeNull();
    expect(summarize([])).toEqual({ answered: 0, correct: 0, errors: 0, accuracy: 0, meanRtMs: 0, msPer90: null });
  });
});
