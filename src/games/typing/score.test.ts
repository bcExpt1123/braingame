import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { describeSettings, normalizeSettings } from './settings';

const base = normalizeSettings({}); // English words, 60 s → ×1

describe('typing score', () => {
  it('adds keystrokes and the no-mistake bonus, minus mistakes', () => {
    const r = computeScore(base, { keys: 300, cleanItems: 40, cleanKeys: 250, misses: 10 });
    expect(r.total).toBe(300 + 250 - 30);
    expect(r.multiplier).toBeUndefined();
  });
  it('scales to a minute and never goes below 0', () => {
    expect(computeScore(normalizeSettings({ durationSec: 30 }), { keys: 100, cleanItems: 0, cleanKeys: 0, misses: 0 }).total).toBe(200);
    expect(computeScore(normalizeSettings({ durationSec: 120 }), { keys: 100, cleanItems: 0, cleanKeys: 0, misses: 0 }).total).toBe(50);
    expect(computeScore(base, { keys: 5, cleanItems: 0, cleanKeys: 0, misses: 10 }).total).toBe(0);
  });
  it('reads the finish stats', () => {
    expect(score(base, { result: 'won', durationMs: 60000, stats: { keys: 50, cleanItems: 3, cleanKeys: 20, misses: 2, wpm: 10 } }).total).toBe(64);
  });
  it('normalizes settings and describes them', () => {
    expect(normalizeSettings({ lang: 'klingon', mode: 'x', durationSec: 7 })).toEqual(base);
    expect(normalizeSettings({ lang: 'japanese', mode: 'text', durationSec: '120' })).toEqual({ lang: 'japanese', mode: 'text', durationSec: 120 });
    expect(describeSettings(normalizeSettings({ lang: 'chinese', mode: 'keys' }))).toBe('Chinese · characters · 60 s');
    expect(scoringRules(normalizeSettings({ lang: 'chinese' })).join(' ')).toContain('pinyin');
  });
});
