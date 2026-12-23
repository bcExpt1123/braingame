import { describe, expect, it } from 'vitest';
import { computeScore, roundMultiplier, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

describe('word list score', () => {
  it('pays per word recalled on every try, minus words not on the list', () => {
    const r = computeScore(normalizeSettings({ kind: 'grouped', delay: false }), { recalled: 25, intrusions: 3 });
    expect(r.parts.map((p) => p.points)).toEqual([250, -30]);
    expect(r.total).toBe(220);
  });
  it('scales by time per word, unrelated words and the delay', () => {
    expect(roundMultiplier(normalizeSettings({ wordMs: 1000, kind: 'unrelated', delay: true }))).toBe(1.52);
    expect(computeScore(normalizeSettings({ wordMs: 3000, kind: 'grouped', delay: false }), { recalled: 10, intrusions: 0 }).total).toBe(90);
  });
  it('reads stats, states the rules and falls back to defaults', () => {
    expect(score(normalizeSettings({ kind: 'grouped', delay: false }), { durationMs: 1, stats: { recalled: 1, intrusions: 4 } }).total).toBe(0);
    expect(scoringRules(normalizeSettings({})).join(' ')).toContain(`Yours: ×${roundMultiplier(normalizeSettings({}))}`);
    expect(roundMultiplier(normalizeSettings({}))).toBeCloseTo(1.27, 1);
    expect(normalizeSettings({ length: 9, wordMs: 5, tries: 7, kind: 'x', delay: 1 })).toEqual(normalizeSettings({}));
  });
});
