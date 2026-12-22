import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { makeRules, makeTrial, makeTrials, summarize, type Answer } from './engine';
import { describeSettings, normalizeSettings, SWITCH_RATES } from './settings';

describe('trials', () => {
  it('has one choice with the same shape and one with the same color, and the answer follows the rule', () => {
    const rng = seededRng(1);
    for (let i = 0; i < 200; i++) {
      const rule = i % 2 ? 'shape' : 'color';
      const t = makeTrial(rule, false, rng);
      const [a, b] = t.choices;
      const shapeIdx = a.shape === t.target.shape ? 0 : 1;
      expect(t.choices[shapeIdx].shape).toBe(t.target.shape);
      expect(t.choices[shapeIdx].color).not.toBe(t.target.color);
      expect(t.choices[1 - shapeIdx].color).toBe(t.target.color);
      expect(t.choices[1 - shapeIdx].shape).not.toBe(t.target.shape);
      expect(t.answer).toBe(rule === 'shape' ? shapeIdx : 1 - shapeIdx);
      expect([a, b]).toHaveLength(2);
    }
  });
  it('switches at about the set rate with the cue shown, and marks switch trials', () => {
    for (const switchRate of SWITCH_RATES) {
      const s = normalizeSettings({ trials: 60, switchRate });
      const rng = seededRng(switchRate.length);
      let switches = 0;
      let total = 0;
      for (let k = 0; k < 50; k++) {
        const trials = makeTrials(s, rng);
        expect(trials).toHaveLength(60);
        expect(trials[0].switched).toBe(false);
        trials.forEach((t, i) => i > 0 && expect(t.switched).toBe(t.rule !== trials[i - 1].rule));
        switches += trials.filter((t) => t.switched).length;
        total += 59;
      }
      const rate = switches / total;
      const want = { rare: 0.2, sometimes: 0.35, often: 0.55 }[switchRate];
      expect(Math.abs(rate - want)).toBeLessThan(0.07);
    }
  });
  it('keeps hidden rules for runs of the set length', () => {
    const rules = makeRules(normalizeSettings({ trials: 60, switchRate: 'rare', cue: 'hidden' }), seededRng(5));
    const runs: number[] = [];
    let run = 1;
    for (let i = 1; i < rules.length; i++) {
      if (rules[i] === rules[i - 1]) run++;
      else {
        runs.push(run);
        run = 1;
      }
    }
    expect(runs.length).toBeGreaterThan(3);
    expect(runs.every((r) => r >= 8 && r <= 12)).toBe(true);
  });
});

describe('summarize', () => {
  it('reports the switch cost from right answers', () => {
    const a = (n: number, switched: boolean, correct: boolean, rtMs: number): Answer => ({ n, rule: 'shape', switched, picked: 0, correct, rtMs });
    expect(summarize([a(1, false, true, 900), a(2, false, true, 600), a(3, true, true, 900), a(4, false, true, 700), a(5, true, false, 400), a(6, true, true, 1000)])).toEqual({
      trials: 6, correct: 5, errors: 1, accuracy: 83, medianMs: 900, medianSwitchMs: 950, medianRepeatMs: 650, switchCostMs: 300, switchErrors: 1, repeatErrors: 0,
    });
    expect(summarize([]).switchCostMs).toBe(0);
  });
});

describe('settings', () => {
  it('normalizes bad input', () => {
    expect(normalizeSettings({ trials: 10, switchRate: 'often', cue: 'x' })).toEqual({ trials: 40, switchRate: 'often', cue: 'shown' });
    expect(describeSettings(normalizeSettings(null))).toBe('40 trials · sometimes switches · cue shown');
  });
});
