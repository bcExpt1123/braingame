import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const basic = normalizeSettings({ patterns: 'basic' }); // ×1
const all10 = { correct: 10, errors: 0, levelSum: 25, medianRtMs: 8000, won: true }; // 400 + 250

describe('number sequences score', () => {
  it('gives 40 + 10 × level per right answer', () => {
    expect(computeScore(basic, all10).total).toBe(650);
  });
  it('speed bonus is capped at +100% and −50%', () => {
    expect(computeScore(basic, { ...all10, medianRtMs: 4000 }).total).toBe(975);
    expect(computeScore(basic, { ...all10, medianRtMs: 0 }).total).toBe(1300);
    expect(computeScore(basic, { ...all10, medianRtMs: 60000 }).total).toBe(325);
  });
  it('takes 25 per wrong answer', () => {
    expect(computeScore(basic, { ...all10, correct: 8, levelSum: 20, errors: 2 }).total).toBe(320 + 200 - 50);
  });
  it('multiplies all patterns by 1.2', () => {
    const r = computeScore(normalizeSettings({ patterns: 'all' }), all10);
    expect(r.total).toBe(780);
    expect(r.multiplier).toEqual({ label: 'All patterns', value: 1.2 });
  });
  it('gives no speed bonus for an unfinished game and reads finish stats', () => {
    expect(computeScore(basic, { ...all10, won: false, medianRtMs: 1 }).total).toBe(650);
    expect(score(basic, { result: 'won', durationMs: 1, stats: { correct: 10, errors: 0, levelSum: 25, medianRtMs: 8000, byPattern: 'x' } }).total).toBe(650);
    expect(scoringRules(basic).join(' ')).toContain('×1.2');
  });
});
