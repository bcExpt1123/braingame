import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { buildTrials, createGame, earlyPress, fits, nextRule, press, ruleText, summarize, timeout, type CardRulesState, type Rule } from './engine';
import { FEATURE_SETS, normalizeSettings, SWITCHES, TRIAL_COUNTS, describeSettings } from './settings';

describe('buildTrials', () => {
  it('builds rule blocks that respect the settings', () => {
    for (const trials of TRIAL_COUNTS)
      for (const sw of SWITCHES)
        for (const fs of FEATURE_SETS) {
          const rng = seededRng(trials + sw.min * 7 + fs.id.length);
          for (let k = 0; k < 10; k++) {
            const t = buildTrials({ trials, switchEvery: sw.id, features: fs.id, speed: 'normal' }, rng);
            expect(t).toHaveLength(trials);
            expect(t[0].newRule).toBe(true);
            let prev: Rule | null = null;
            let start = 0;
            const blocks: number[] = [];
            t.forEach((x, i) => {
              expect(x.match).toBe(fits(x.card, x.rule));
              expect((fs.features as readonly string[]).includes(x.rule.feature)).toBe(true);
              if (x.newRule) {
                if (i > 0) blocks.push(i - start);
                start = i;
                if (prev) expect(x.rule).not.toEqual(prev);
                prev = x.rule;
              } else expect(x.rule).toEqual(t[i - 1].rule);
              if (x.lure) {
                expect(x.match).toBe(false);
                const before = t.slice(0, i).reverse().find((y) => y.rule !== x.rule);
                expect(before && fits(x.card, before.rule)).toBe(true);
              }
            });
            blocks.push(t.length - start);
            for (const b of blocks) expect(b).toBeGreaterThanOrEqual(Math.min(sw.min, trials));
            for (const b of blocks.slice(0, -1)) expect(b).toBeLessThanOrEqual(sw.max);
            const share = t.filter((x) => x.match).length / t.length;
            expect(share).toBeGreaterThan(0.3);
            expect(share).toBeLessThan(0.5);
          }
        }
  });

  it('moves to a new rule, never the same one', () => {
    const rng = seededRng(3);
    let prev = nextRule(['color'], null, rng);
    for (let i = 0; i < 50; i++) {
      const r = nextRule(['color'], prev, rng);
      expect(r.value).not.toBe(prev.value);
      prev = r;
    }
  });
});

describe('responses', () => {
  const state = (): CardRulesState => createGame(normalizeSettings({ trials: 30 }), seededRng(9));
  it('scores presses and holds against the rule', () => {
    let s = state();
    const first = s.trials[0];
    const r = first.match ? press(s, 400) : timeout(s);
    expect(r.response!.result).toBe(first.match ? 'hit' : 'correct_rejection');
    s = r.state;
    const second = s.trials[1];
    const r2 = second.match ? timeout(s) : press(s, 300);
    expect(r2.response!.result).toBe(second.match ? 'miss' : 'false_alarm');
    s = earlyPress(r2.state);
    const sum = summarize(s);
    expect(sum.early).toBe(1);
    expect(sum.accuracy).toBe(50);
    expect(sum.hits + sum.correctRejections).toBe(1);
  });
  it('counts false presses on old-rule cards', () => {
    let s = state();
    while (s.responses.length < s.trials.length) s = press(s, 300).state;
    const sum = summarize(s);
    expect(sum.oldRulePresses).toBe(s.trials.filter((t) => t.lure).length);
    expect(sum.oldRulePresses).toBeGreaterThan(0);
    expect(sum.misses).toBe(0);
    expect(sum.rules).toBe(s.trials.filter((t) => t.newRule).length);
  });
});

describe('text', () => {
  it('names rules', () => {
    expect(ruleText({ feature: 'color', value: 0 })).toBe('red cards');
    expect(ruleText({ feature: 'shape', value: 0 })).toBe('circles');
    expect(ruleText({ feature: 'fill', value: 1 })).toBe('outlined cards');
    expect(describeSettings(normalizeSettings({ speed: 'x' }))).toBe('45 cards · rule changes sometimes · color + shape · normal');
  });
});
