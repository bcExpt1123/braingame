import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  CHOICES,
  createState,
  dealTrial,
  directionOf,
  MAX_LEVEL,
  nextLevel,
  pickProbe,
  pointsFor,
  radiusPx,
  RADII,
  recordAnswer,
  ringAngles,
  SIDE_ARC,
  spotAt,
  summarize,
  widestByDirection,
  type TrialRecord,
} from './engine';
import { isGameLetter, LETTERS, letterPx, pickLetters } from './letters';
import { normalizeSettings } from './settings';

describe('ring positions', () => {
  it('spaces letters evenly all around', () => {
    for (const n of [4, 5, 6, 8]) {
      const a = ringAngles(n, 'all', seededRng(n)).sort((x, y) => x - y);
      for (let i = 1; i < n; i++) expect(a[i] - a[i - 1]).toBeCloseTo(360 / n);
    }
  });
  it('keeps letters within the side arcs in left-and-right mode, the extra one on the right', () => {
    for (const n of [4, 5, 6, 8]) {
      const a = ringAngles(n, 'lr', seededRng(n + 10));
      const dirs = a.map(directionOf);
      expect(dirs.filter((d) => d === 'right')).toHaveLength(Math.ceil(n / 2));
      expect(dirs.filter((d) => d === 'left')).toHaveLength(Math.floor(n / 2));
      for (const x of a) {
        const off = Math.min(Math.abs(((x + 180) % 360) - 180), Math.abs(x - 180));
        expect(off).toBeLessThanOrEqual(SIDE_ARC + 5);
      }
    }
  });
  it('places spots on the ring', () => {
    const p = spotAt(90, 0.5);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0.5);
    expect(directionOf(90)).toBe('down');
    expect(directionOf(-10)).toBe('right');
    expect(directionOf(200)).toBe('left');
    expect(directionOf(271)).toBe('up');
  });
  it('fits the widest ring and its letters in the field', () => {
    for (const half of [150, 280, 400]) {
      const r = radiusPx(MAX_LEVEL, half);
      expect(r + letterPx(r) * 0.6).toBeLessThan(half);
    }
  });
});

describe('trials', () => {
  it('deals unique letters, a probe, and choices that include the answer', () => {
    const rng = seededRng(4);
    for (let i = 0; i < 50; i++) {
      const t = dealTrial(6, 'all', {}, rng);
      expect(new Set(t.letters).size).toBe(6);
      expect(t.letters.every((l) => LETTERS.includes(l))).toBe(true);
      expect(t.choices).toHaveLength(CHOICES);
      expect(new Set(t.choices).size).toBe(CHOICES);
      expect(t.choices).toContain(t.letters[t.probe]);
    }
  });
  it('asks about the direction asked least', () => {
    const angles = [0, 90, 180, 270];
    expect(pickProbe(angles, { right: 2, down: 2, left: 1, up: 2 }, seededRng(1))).toBe(2);
  });
  it('balances directions over a game', () => {
    let st = createState(normalizeSettings({ letters: 6, trials: 40 }));
    const rng = seededRng(7);
    for (let i = 0; i < 40; i++) st = recordAnswer(st, dealTrial(6, 'all', st.asked, rng), 'A', 500).state;
    const n = Object.values(st.asked);
    expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(1);
  });
  it('leaves out the shell shortcut keys', () => {
    for (const k of ['N', 'P', 'S', 'X']) expect(LETTERS).not.toContain(k);
    expect(isGameLetter('a')).toBe(true);
    expect(isGameLetter('n')).toBe(false);
    expect(isGameLetter('Enter')).toBe(false);
  });
  it('picks letters without the excluded ones', () => {
    expect(pickLetters(5, seededRng(2), ['A', 'B'])).not.toContain('A');
  });
});

describe('adaptive distance', () => {
  it('widens after two right and closes in after a miss', () => {
    let s = { level: 2, streak: 0 };
    s = nextLevel(s, true);
    expect(s.level).toBe(2);
    s = nextLevel(s, true);
    expect(s.level).toBe(3);
    s = nextLevel(s, false);
    expect(s.level).toBe(2);
    expect(nextLevel({ level: 0, streak: 0 }, false).level).toBe(0);
    expect(nextLevel({ level: MAX_LEVEL, streak: 1 }, true).level).toBe(MAX_LEVEL);
  });
  it('records answers, ignoring case, and moves the ring', () => {
    let st = { ...createState(normalizeSettings({ startLevel: 3 })), total: 3 };
    const t = dealTrial(4, 'all', {}, seededRng(3));
    const target = t.letters[t.probe];
    let r = recordAnswer(st, t, target.toLowerCase(), 600);
    expect(r.record).toMatchObject({ correct: true, level: 3, radius: RADII[3], target });
    st = recordAnswer(r.state, t, target, 600).state;
    expect(st.stair.level).toBe(4);
    r = recordAnswer(st, t, target === 'A' ? 'B' : 'A', 900);
    expect(r.record.correct).toBe(false);
    expect(r.state.stair.level).toBe(3);
    expect(r.done).toBe(true);
  });
});

describe('results', () => {
  const rec = (direction: TrialRecord['direction'], level: number, correct: boolean): TrialRecord => ({ direction, level, radius: RADII[level], target: 'A', answer: correct ? 'A' : 'B', correct, rtMs: 500 });
  it('finds the widest ring read reliably in each direction', () => {
    const records = [rec('left', 2, true), rec('left', 2, true), rec('left', 4, true), rec('left', 4, false), rec('left', 4, true), rec('left', 5, true), rec('right', 3, true), rec('right', 3, false)];
    const w = widestByDirection(records, 'lr');
    expect(w.left).toBe(4);
    expect(w.right).toBeNull();
  });
  it('sums up', () => {
    const st = { ...createState(normalizeSettings({})), records: [rec('up', 0, true), rec('up', 6, true), rec('down', 6, false)] };
    const s = summarize(st);
    expect(s).toMatchObject({ correct: 2, wrong: 1, accuracy: 67, widestLevel: 6 });
    expect(s.correctPoints).toBe(pointsFor(RADII[0]) + pointsFor(RADII[6]));
  });
  it('pays more for wider rings', () => {
    expect(pointsFor(RADII[0])).toBe(16);
    expect(pointsFor(RADII[MAX_LEVEL])).toBe(42);
  });
  it('grows letters with distance', () => {
    expect(letterPx(200)).toBeGreaterThan(letterPx(50));
    expect(letterPx(0)).toBe(16);
  });
});
