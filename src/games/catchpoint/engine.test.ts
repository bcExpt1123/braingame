import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  BALL_R,
  buildTrials,
  createGame,
  crossMs,
  currentTrial,
  CUTOFF_MS,
  errorText,
  HIDDEN_RANGE,
  isDone,
  LEVELS,
  levelFor,
  LINE_RANGE,
  makeTrial,
  MIN_VISIBLE,
  miss,
  pointsFor,
  positionAt,
  press,
  rerollTrial,
  SPEED_CHANGE_BY_LEVEL,
  SPEED_MIN,
  speedMaxFor,
  summarize,
  tendencyText,
  visibleMs,
  type Trial,
} from './engine';
import { describeSettings, normalizeSettings, TRACK_W } from './settings';

const settings = normalizeSettings({});
const trial = (o: Partial<Trial> = {}): Trial => ({ level: 1, startX: 40, coverX: 240, lineX: 320, v0: 100, v1: 100, ...o });

describe('settings', () => {
  it('normalizes and describes', () => {
    expect(normalizeSettings(undefined)).toEqual({ cover: 'short', speedChanges: true, trials: 20 });
    expect(normalizeSettings({ cover: 'long', speedChanges: false, trials: 30 })).toEqual({ cover: 'long', speedChanges: false, trials: 30 });
    expect(normalizeSettings({ cover: 'huge', speedChanges: 'no', trials: 7 })).toEqual(settings);
    expect(describeSettings(normalizeSettings({ cover: 'long', speedChanges: false, trials: 10 }))).toBe('long cover · steady speed · 10 trials');
  });
});

describe('motion', () => {
  it('rolls at a steady speed and crosses the line on time', () => {
    const t = trial();
    expect(positionAt(t, 0)).toBe(40);
    expect(positionAt(t, 1000)).toBeCloseTo(140);
    expect(visibleMs(t)).toBeCloseTo(2000);
    expect(crossMs(t)).toBeCloseTo(2800);
    expect(positionAt(t, crossMs(t))).toBeCloseTo(320);
  });

  it('changes speed evenly while visible, then keeps the speed it had at the cover', () => {
    for (const v1 of [80, 125]) {
      const t = trial({ v1 });
      const T1 = visibleMs(t);
      expect(positionAt(t, T1)).toBeCloseTo(t.coverX, 6);
      // Speed at the cover is v1: a small step either side of T1 moves at v1.
      const dt = 1;
      const before = (positionAt(t, T1) - positionAt(t, T1 - dt)) / (dt / 1000);
      const after = (positionAt(t, T1 + dt) - positionAt(t, T1)) / (dt / 1000);
      expect(before).toBeCloseTo(v1, 0);
      expect(after).toBeCloseTo(v1, 6);
      expect(positionAt(t, crossMs(t))).toBeCloseTo(t.lineX, 6);
      // Always moving forward.
      let prev = -Infinity;
      for (let ms = 0; ms <= crossMs(t); ms += 10) {
        const x = positionAt(t, ms);
        expect(x).toBeGreaterThan(prev);
        prev = x;
      }
    }
  });
});

describe('trials', () => {
  it('rise in level through the round', () => {
    expect(Array.from({ length: 20 }, (_, i) => levelFor(i, 20))).toEqual([...Array(5).fill(1), ...Array(5).fill(2), ...Array(5).fill(3), ...Array(5).fill(4)]);
    expect(levelFor(9, 10)).toBe(LEVELS);
  });

  it('stay on the track with a fair visible run, for both covers', () => {
    for (const cover of ['short', 'long'] as const) {
      const cfg = normalizeSettings({ cover, trials: 30 });
      const rng = seededRng(cover === 'short' ? 1 : 2);
      for (let k = 0; k < 20; k++) {
        for (const t of buildTrials(cfg, rng)) {
          expect(t.lineX).toBeGreaterThanOrEqual(LINE_RANGE[0]);
          expect(t.lineX).toBeLessThanOrEqual(LINE_RANGE[1] + 0.1);
          const hidden = t.lineX - t.coverX;
          expect(hidden).toBeGreaterThanOrEqual(HIDDEN_RANGE[cover][0] - 0.2);
          expect(hidden).toBeLessThanOrEqual(HIDDEN_RANGE[cover][1] + 0.2);
          expect(t.coverX - t.startX).toBeGreaterThanOrEqual(MIN_VISIBLE - 0.2);
          expect(t.startX).toBeGreaterThanOrEqual(BALL_R);
          expect(t.lineX).toBeLessThan(TRACK_W);
          expect(t.v0).toBeGreaterThanOrEqual(SPEED_MIN);
          expect(t.v0).toBeLessThanOrEqual(speedMaxFor(t.level) + 0.1);
        }
      }
    }
  });

  it('vary from trial to trial', () => {
    const ts = buildTrials(normalizeSettings({ trials: 30 }), seededRng(5));
    expect(new Set(ts.map((t) => t.lineX)).size).toBeGreaterThan(25);
    expect(new Set(ts.map((t) => t.v0)).size).toBeGreaterThan(25);
    expect(new Set(ts.map((t) => t.coverX)).size).toBeGreaterThan(25);
  });

  it('change speed only from level 2 with speed changes on, by the level amount, both ways', () => {
    const on = buildTrials(normalizeSettings({ trials: 30 }), seededRng(3));
    for (const t of on) {
      const change = Math.abs(t.v1 - t.v0) / t.v0;
      expect(change).toBeCloseTo(SPEED_CHANGE_BY_LEVEL[t.level - 1], 2);
    }
    expect(on.some((t) => t.v1 > t.v0)).toBe(true);
    expect(on.some((t) => t.v1 < t.v0)).toBe(true);
    const off = buildTrials(normalizeSettings({ trials: 30, speedChanges: false }), seededRng(3));
    expect(off.every((t) => t.v1 === t.v0)).toBe(true);
  });

  it('hide the ball longer with the long cover', () => {
    const hiddenMs = (cover: 'short' | 'long') => {
      const ts = buildTrials(normalizeSettings({ cover, trials: 30, speedChanges: false }), seededRng(9));
      return ts.reduce((a, t) => a + (crossMs(t) - visibleMs(t)), 0) / ts.length;
    };
    expect(hiddenMs('long')).toBeGreaterThan(hiddenMs('short') * 1.6);
  });

  it('can be replaced after a pause, at the same level', () => {
    const s = createGame(settings, seededRng(4));
    const r = rerollTrial(s, settings, seededRng(99));
    expect(r.trials[0]).not.toEqual(s.trials[0]);
    expect(r.trials[0].level).toBe(s.trials[0].level);
    expect(r.trials.slice(1)).toEqual(s.trials.slice(1));
    expect(makeTrial(settings, 3, seededRng(1)).level).toBe(3);
  });
});

describe('presses and scoring', () => {
  it('scores 100 dead on, falling evenly to 0 at the cut-off', () => {
    expect(pointsFor(0)).toBe(100);
    expect(pointsFor(-150)).toBe(50);
    expect(pointsFor(30)).toBe(90);
    expect(pointsFor(CUTOFF_MS - 1)).toBe(0);
    expect(pointsFor(CUTOFF_MS)).toBe(0);
    expect(pointsFor(-2000)).toBe(0);
  });

  it('records presses and misses until the round is done', () => {
    let s = createGame(normalizeSettings({ trials: 10 }), seededRng(1));
    const errors = [-40, 25, 10, -500, 60, -15, 0, 400];
    for (const e of errors) s = press(s, e).state;
    expect(currentTrial(s)).toBe(s.trials[8]);
    s = miss(s).state;
    const last = press(s, -20);
    expect(last.done).toBe(true);
    s = last.state;
    expect(isDone(s)).toBe(true);
    expect(s.records.map((r) => r.kind)).toEqual(['hit', 'hit', 'hit', 'off', 'hit', 'hit', 'hit', 'off', 'miss', 'hit']);
    const sum = summarize(s);
    expect(sum.hits).toBe(7);
    expect(sum.off).toBe(2);
    expect(sum.misses).toBe(1);
    expect(sum.perfect).toBe(4); // 10, -15, 0, -20
    expect(sum.points).toBe([-40, 25, 10, 60, -15, 0, -20].reduce((a, e) => a + pointsFor(e), 0));
    // Over the 9 presses: |errors| 40 25 10 500 60 15 0 400 20.
    expect(sum.avgErrorMs).toBe(Math.round((40 + 25 + 10 + 500 + 60 + 15 + 0 + 400 + 20) / 9));
    expect(sum.medianErrorMs).toBe(25);
    expect(sum.early).toBe(4);
    expect(sum.late).toBe(4);
    expect(sum.bestErrorMs).toBe(0);
  });

  it('reports the lean early or late from the median signed error', () => {
    let s = createGame(normalizeSettings({ trials: 10 }), seededRng(1));
    for (const e of [30, 45, 50, 20, -10, 60, 35]) s = press(s, e).state;
    const sum = summarize(s);
    expect(sum.biasMs).toBe(35);
    expect(tendencyText(sum)).toBe('you tend to press 35 ms late');
    expect(tendencyText({ biasMs: -42, early: 3, late: 1 })).toBe('you tend to press 42 ms early');
    expect(tendencyText({ biasMs: 4, early: 3, late: 3 })).toBe('no clear lean early or late');
    expect(tendencyText({ biasMs: 0, early: 0, late: 0 })).toBeNull();
    expect(errorText(0)).toBe('dead on');
    expect(errorText(-7)).toBe('7 ms early');
  });

  it('logs the speed change with each record', () => {
    const s = { trials: [trial({ v0: 100, v1: 114, level: 3 })], records: [] };
    expect(press(s, 12).record).toEqual({ errorMs: 12, kind: 'hit', points: 96, level: 3, speedChangePct: 14 });
    expect(miss(s).record.speedChangePct).toBe(14);
  });
});
