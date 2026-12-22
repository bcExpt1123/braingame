import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import {
  answer,
  buildTrials,
  createGame,
  createPatches,
  currentStage,
  currentTrial,
  DIFFERENCES,
  DISTANCES,
  FIELD,
  MAX_LEVEL,
  nextLevel,
  PATCH_R,
  patchAngles,
  patchCenters,
  pointsFor,
  rerollTrial,
  stageFor,
  stepPatches,
  summarize,
  timeout,
} from './engine';
import { normalizeSettings, PATCH_COUNTS } from './settings';

const settings = normalizeSettings({ patches: 6, trials: 30 });

describe('trials', () => {
  it('has exactly one odd patch per trial, spread evenly and never twice in a row in the same spot', () => {
    for (const patches of PATCH_COUNTS) {
      const trials = buildTrials(normalizeSettings({ patches, trials: 40 }), seededRng(patches));
      expect(trials).toHaveLength(40);
      const counts = Array(patches).fill(0);
      trials.forEach((t, i) => {
        expect(t.odd).toBeGreaterThanOrEqual(0);
        expect(t.odd).toBeLessThan(patches);
        counts[t.odd]++;
        if (i > 0) expect(t.odd).not.toBe(trials[i - 1].odd);
      });
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });
  it('turns only the odd patch, by the current angle', () => {
    const t = { odd: 2, baseAngle: 350, turn: 1 as const };
    expect(patchAngles(t, 5, 30)).toEqual([350, 350, 20, 350, 350]);
    expect(patchAngles({ ...t, turn: -1 }, 5, 30)[2]).toBe(320);
  });
  it('builds patches that drift as the trial says', () => {
    const trial = buildTrials(settings, seededRng(3))[0];
    const patches = createPatches(trial, 6, stageFor(0, 0));
    expect(patches).toHaveLength(6);
    const odd = patches.filter((p) => p.angle !== trial.baseAngle);
    expect(odd).toHaveLength(1);
    expect(patches.indexOf(odd[0])).toBe(trial.odd);
  });
});

describe('layout', () => {
  it('keeps patches apart and inside the field at every count and distance', () => {
    for (const n of PATCH_COUNTS) {
      for (const d of DISTANCES) {
        const c = patchCenters(n, d, 17);
        c.forEach((p, i) => {
          expect(Math.hypot(p.x, p.y) + PATCH_R).toBeLessThanOrEqual(FIELD);
          const q = c[(i + 1) % n];
          expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(2 * PATCH_R);
        });
      }
    }
  });
  it('starts at the top when the rotation is 0', () => {
    const [first] = patchCenters(4, 0.5, 0);
    expect(first.x).toBeCloseTo(0);
    expect(first.y).toBeCloseTo(-50);
  });
  it('keeps every dot in its patch as it moves', () => {
    const trial = buildTrials(settings, seededRng(9))[0];
    const patches = createPatches(trial, 6, stageFor(4, 0));
    const rng = seededRng(1);
    for (let i = 0; i < 300; i++) stepPatches(patches, 30, rng);
    for (const p of patches) for (const d of p.dots) expect(Math.hypot(d.x, d.y)).toBeLessThanOrEqual(PATCH_R + 1e-9);
  });
});

describe('adaptive difficulty', () => {
  it('alternately pushes the ring out and narrows the angle', () => {
    expect(stageFor(0, 0)).toEqual({ distance: DISTANCES[0], difference: DIFFERENCES[0] });
    expect(stageFor(1, 0)).toEqual({ distance: DISTANCES[1], difference: DIFFERENCES[0] });
    expect(stageFor(2, 0)).toEqual({ distance: DISTANCES[1], difference: DIFFERENCES[1] });
    expect(stageFor(MAX_LEVEL, 0)).toEqual({ distance: DISTANCES.at(-1), difference: DIFFERENCES.at(-1) });
    expect(stageFor(0, 4).distance).toBe(DISTANCES[4]);
    expect(stageFor(99, 4).distance).toBe(DISTANCES.at(-1));
  });
  it('goes up after two right and down after one miss', () => {
    let s = { level: 3, streak: 0 };
    s = nextLevel(s, true);
    expect(s).toEqual({ level: 3, streak: 1 });
    s = nextLevel(s, true);
    expect(s).toEqual({ level: 4, streak: 0 });
    s = nextLevel(s, false);
    expect(s).toEqual({ level: 3, streak: 0 });
    expect(nextLevel({ level: 0, streak: 0 }, false).level).toBe(0);
    expect(nextLevel({ level: MAX_LEVEL, streak: 1 }, true).level).toBe(MAX_LEVEL);
  });
  it('records answers and moves the staircase through a game', () => {
    let st = createGame(settings, seededRng(5));
    for (let i = 0; i < 4; i++) st = answer(st, currentTrial(st)!.odd, 600).state;
    expect(st.level).toBe(2);
    expect(currentStage(st)).toEqual(stageFor(2, 0));
    const wrong = answer(st, (currentTrial(st)!.odd + 1) % 6, 800);
    expect(wrong.record.result).toBe('wrong');
    expect(wrong.state.level).toBe(1);
    const late = timeout(wrong.state);
    expect(late.record).toMatchObject({ result: 'timeout', answer: null, rtMs: null });
    expect(late.state.level).toBe(0);
  });
  it('finishes after the last trial and sums up', () => {
    let st = createGame(normalizeSettings({ trials: 20 }), seededRng(2));
    let done = false;
    let i = 0;
    while (!done) {
      const r = i % 5 === 4 ? timeout(st) : answer(st, currentTrial(st)!.odd, 500);
      st = r.state;
      done = r.done;
      i++;
    }
    const s = summarize(st);
    expect(s).toMatchObject({ correct: 16, wrong: 0, timeouts: 4, accuracy: 80, medianRtMs: 500 });
    expect(s.correctPoints).toBe(st.records.filter((r) => r.result === 'correct').reduce((a, r) => a + pointsFor(r.distance, r.difference), 0));
    expect(s.farthest).toBeGreaterThan(DISTANCES[0]);
    expect(s.smallestDifference).toBeLessThan(90);
  });
  it('keeps the odd spot when a trial is replayed after a pause', () => {
    const st = createGame(settings, seededRng(4));
    const again = rerollTrial(st, seededRng(8));
    expect(currentTrial(again)!.odd).toBe(currentTrial(st)!.odd);
    expect(currentTrial(again)!.seed).not.toBe(currentTrial(st)!.seed);
  });
});

describe('points', () => {
  it('pays more further out and for a smaller angle', () => {
    expect(pointsFor(DISTANCES[0], 90)).toBe(18);
    expect(pointsFor(DISTANCES.at(-1)!, 12)).toBe(53);
    expect(pointsFor(0.7, 30)).toBeGreaterThan(pointsFor(0.5, 30));
    expect(pointsFor(0.5, 20)).toBeGreaterThan(pointsFor(0.5, 40));
  });
});
