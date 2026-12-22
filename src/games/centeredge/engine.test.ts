import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerTrial, createTrial, distractorCount, DISTRACTOR_FROM_LEVEL, EDGE_XY, levelOf, MAX_DISTRACTORS, startStair, stepStair, summarize, type Answer } from './engine';
import { describeSettings, LEVELS, normalizeSettings } from './settings';

describe('staircase', () => {
  it('steps shorter after two right, longer after any mistake', () => {
    let s = startStair(250);
    expect(LEVELS[s.level]).toBe(250);
    s = stepStair(s, true);
    expect(LEVELS[s.level]).toBe(250);
    s = stepStair(s, true);
    expect(LEVELS[s.level]).toBe(200);
    s = stepStair(s, true);
    s = stepStair(s, false);
    expect(LEVELS[s.level]).toBe(250);
    expect(s.streak).toBe(0);
    expect(s.reversals).toEqual([200]);
  });
  it('stays inside the levels', () => {
    let s = startStair(400);
    for (let i = 0; i < 10; i++) s = stepStair(s, false);
    expect(LEVELS[s.level]).toBe(500);
    for (let i = 0; i < 60; i++) s = stepStair(s, true);
    expect(LEVELS[s.level]).toBe(32);
    expect(levelOf(999)).toBe(levelOf(250));
  });
});

describe('trials', () => {
  it('adds distractors only from 200 ms, and never on the sign', () => {
    expect(distractorCount(DISTRACTOR_FROM_LEVEL - 1, true)).toBe(0);
    expect(distractorCount(DISTRACTOR_FROM_LEVEL, true)).toBe(2);
    expect(distractorCount(LEVELS.length - 1, true)).toBe(MAX_DISTRACTORS);
    expect(distractorCount(LEVELS.length - 1, false)).toBe(0);
    const rng = seededRng(5);
    let prev = null;
    for (let i = 0; i < 200; i++) {
      const t = createTrial(LEVELS.length - 1, true, prev, rng);
      if (prev) expect(t.spot).not.toBe(prev.spot);
      expect(t.distractors).toHaveLength(MAX_DISTRACTORS);
      const sign = EDGE_XY[t.spot];
      expect(t.distractors.some((d) => d.x === sign.x && d.y === sign.y)).toBe(false);
      expect(new Set(t.distractors.map((d) => `${d.x},${d.y}`)).size).toBe(MAX_DISTRACTORS);
      prev = t;
    }
  });
  it('marks answers and summarizes', () => {
    const t = createTrial(3, false, null, seededRng(1));
    const right = answerTrial(t, 1, t.vehicle, t.spot);
    const wrong = answerTrial(t, 2, t.vehicle === 0 ? 1 : 0, t.spot);
    expect(right.correct).toBe(true);
    expect(wrong).toMatchObject({ vehicleRight: false, spotRight: true, correct: false });
    const answers: Answer[] = [right, wrong];
    const s = summarize(answers, stepStair(startStair(250), true));
    expect(s).toMatchObject({ trials: 2, correct: 1, vehicleRight: 1, spotRight: 2, accuracy: 50, finalMs: 250, bestMs: 250 });
  });
  it('normalizes settings', () => {
    expect(normalizeSettings({ startMs: 100, distractors: false, trials: 40 })).toEqual({ startMs: 100, distractors: false, trials: 40 });
    expect(describeSettings(normalizeSettings({ startMs: 7 }))).toBe('from 250 ms · distractors · 30 trials');
  });
});
