import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answerTrial, leafAt, LEAVES, makeTrial, makeTrials, summarize, type Answer } from './engine';
import { describeSettings, normalizeSettings } from './settings';

describe('trials', () => {
  it('answers by pointing for orange and by moving for green, mostly with the two different', () => {
    const rng = seededRng(2);
    let inc = 0;
    for (let i = 0; i < 400; i++) {
      const t = makeTrial(i % 2 ? 'point' : 'move', false, rng);
      expect(t.answer).toBe(t.task === 'point' ? t.point : t.move);
      expect(t.congruent).toBe(t.point === t.move);
      expect(t.leaves).toHaveLength(LEAVES);
      if (!t.congruent) inc++;
    }
    expect(inc / 400).toBeGreaterThan(0.68);
    expect(inc / 400).toBeLessThan(0.82);
  });
  it('switches the task at about the set rate and marks switch trials', () => {
    const s = normalizeSettings({ trials: 60, switchRate: 'often' });
    const rng = seededRng(9);
    let sw = 0;
    for (let k = 0; k < 40; k++) {
      const ts = makeTrials(s, rng);
      expect(ts[0].switched).toBe(false);
      ts.forEach((t, i) => i > 0 && expect(t.switched).toBe(t.task !== ts[i - 1].task));
      sw += ts.filter((t) => t.switched).length;
    }
    expect(sw / (40 * 59)).toBeGreaterThan(0.43);
    expect(sw / (40 * 59)).toBeLessThan(0.57);
  });
  it('moves leaves the right way and wraps them inside the field', () => {
    expect(leafAt({ x: 0.5, y: 0.5 }, 'right', 1000, 0.2)).toEqual({ x: 0.7, y: 0.5 });
    const p = leafAt({ x: 0.5, y: 0.1 }, 'up', 1000, 0.3);
    expect(p.x).toBe(0.5);
    expect(p.y).toBeCloseTo(0.8);
  });
});

describe('answers', () => {
  const t = makeTrial('move', true, seededRng(4));
  it('marks right, wrong and missed answers', () => {
    expect(answerTrial(t, 1, t.answer, 512.3)).toMatchObject({ result: 'correct', rtMs: 512 });
    expect(answerTrial(t, 1, t.answer === 'up' ? 'down' : 'up', 400).result).toBe('wrong');
    expect(answerTrial(t, 1, null, null)).toMatchObject({ result: 'miss', rtMs: null });
  });
  it('summarizes with the switch cost', () => {
    const a = (n: number, switched: boolean, result: Answer['result'], rtMs: number | null, congruent = false): Answer => ({
      n, task: 'point', switched, congruent, answer: 'up', said: 'up', result, rtMs,
    });
    expect(summarize([a(1, false, 'correct', 700), a(2, false, 'correct', 600), a(3, true, 'correct', 900), a(4, true, 'wrong', 500), a(5, false, 'miss', null, true)])).toEqual({
      trials: 5, correct: 3, wrong: 1, missed: 1, accuracy: 60, medianMs: 700, switchCostMs: 300, incongruentAccuracy: 75, switchCorrect: 1,
    });
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ trials: '60', switchRate: 'x', speed: 'fast' })).toEqual({ trials: 60, switchRate: 'sometimes', speed: 'fast' });
    expect(describeSettings(normalizeSettings(null))).toBe('40 trials · sometimes switches · medium');
  });
});
