import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { letterPx } from '../ringreader/letters';
import {
  buildSides,
  CHOICES,
  createState,
  currentSide,
  dealTrial,
  LETTER_WIDTH,
  letterXs,
  longestRun,
  MAX_LEVEL,
  MAX_RUN,
  nextLevel,
  pointsFor,
  recordAnswer,
  SPACINGS,
  summarize,
  tightestBySide,
  type TrialRecord,
} from './engine';
import { DISTANCES, normalizeSettings } from './settings';

describe('balanced sides', () => {
  it('splits "both" evenly with no long runs', () => {
    for (const n of [20, 30, 40, 21]) {
      for (let seed = 1; seed <= 20; seed++) {
        const s = buildSides('both', n, seededRng(seed));
        expect(s).toHaveLength(n);
        const lefts = s.filter((x) => x === 'left').length;
        expect(Math.abs(lefts - (n - lefts))).toBeLessThanOrEqual(1);
        expect(longestRun(s)).toBeLessThanOrEqual(MAX_RUN);
      }
    }
  });
  it('keeps one side when asked', () => {
    expect(new Set(buildSides('left', 20))).toEqual(new Set(['left']));
    expect(new Set(buildSides('right', 20))).toEqual(new Set(['right']));
  });
  it('measures runs', () => {
    expect(longestRun(['left', 'left', 'right', 'right', 'right', 'left'])).toBe(3);
    expect(longestRun([])).toBe(0);
  });
});

describe('trials', () => {
  it('deals three different letters and choices that include them', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 40; i++) {
      const t = dealTrial('left', rng);
      expect(new Set(t.letters).size).toBe(3);
      expect(t.choices).toHaveLength(CHOICES);
      expect(new Set(t.choices).size).toBe(CHOICES);
      for (const l of t.letters) expect(t.choices).toContain(l);
    }
  });
  it('places the letters at the distance, spaced in letter widths, on the chosen side', () => {
    const [a, b, c] = letterXs('right', 0.45, 2, 30, 300);
    expect(b).toBeCloseTo(0.45);
    expect(c - b).toBeCloseTo((2 * LETTER_WIDTH * 30) / 300);
    expect(b - a).toBeCloseTo(c - b);
    expect(letterXs('left', 0.45, 2, 30, 300)[1]).toBeCloseTo(-0.45);
  });
  it('fits the widest spacing at the farthest distance in the field', () => {
    for (const half of [160, 300, 420]) {
      const d = DISTANCES.at(-1)!.value;
      const size = letterPx(d * half);
      const xs = letterXs('right', d, SPACINGS[0], size, half);
      expect(xs[2] + (LETTER_WIDTH * size) / 2 / half).toBeLessThan(1);
    }
  });
});

describe('adaptive spacing', () => {
  it('squeezes after two right and spreads after a miss', () => {
    let s = { level: 3, streak: 0 };
    s = nextLevel(s, true);
    expect(s.level).toBe(3);
    s = nextLevel(s, true);
    expect(s.level).toBe(4);
    expect(SPACINGS[4]).toBeLessThan(SPACINGS[3]);
    s = nextLevel(s, false);
    expect(s.level).toBe(3);
    expect(nextLevel({ level: 0, streak: 0 }, false).level).toBe(0);
    expect(nextLevel({ level: MAX_LEVEL, streak: 1 }, true).level).toBe(MAX_LEVEL);
  });
  it('keeps a separate spacing for each side', () => {
    let st = createState(normalizeSettings({ side: 'both', startSpacing: 2 }), seededRng(5));
    st = { ...st, sides: ['left', 'left', 'right'] };
    const t1 = dealTrial('left', seededRng(1));
    st = recordAnswer(st, t1, t1.letters[1], 500).state;
    st = recordAnswer(st, t1, t1.letters[1].toLowerCase(), 500).state;
    expect(st.stairs.left.level).toBe(3);
    expect(st.stairs.right.level).toBe(2);
    expect(currentSide(st)).toBe('right');
    const t2 = dealTrial('right', seededRng(2));
    const r = recordAnswer(st, t2, t2.letters[0], 700);
    expect(r.record).toMatchObject({ correct: false, flanker: true, side: 'right', level: 2 });
    expect(r.state.stairs.right.level).toBe(1);
    expect(r.done).toBe(true);
  });
});

describe('results', () => {
  const rec = (side: TrialRecord['side'], level: number, correct: boolean, flanker = false): TrialRecord => ({ side, level, spacing: SPACINGS[level], target: 'A', answer: correct ? 'A' : 'B', correct, flanker, rtMs: 400 });
  it('finds the tightest spacing read reliably on each side', () => {
    const r = [rec('left', 3, true), rec('left', 3, true), rec('left', 5, true), rec('left', 5, false), rec('left', 6, true), rec('right', 2, false), rec('right', 2, true)];
    expect(tightestBySide(r)).toEqual({ left: 3, right: null });
  });
  it('sums up, counting outer-letter mix-ups', () => {
    const st = { ...createState(normalizeSettings({})), records: [rec('left', 0, true), rec('right', 9, true), rec('right', 9, false, true)] };
    const s = summarize(st);
    expect(s).toMatchObject({ correct: 2, wrong: 1, flankerErrors: 1, accuracy: 67 });
    expect(s.correctPoints).toBe(pointsFor(3) + pointsFor(0.92));
  });
  it('pays more for tighter spacing', () => {
    expect(pointsFor(SPACINGS[0])).toBe(10);
    expect(pointsFor(SPACINGS[MAX_LEVEL])).toBe(52);
  });
});
