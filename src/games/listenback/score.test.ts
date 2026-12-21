import { describe, expect, it } from 'vitest';
import { computeScore, score, scoringRules } from './score';
import { normalizeSettings } from './settings';

const normal = normalizeSettings({});

describe('listen back score', () => {
  it('gives 20 × N per hit and takes 20 × N per false alarm', () => {
    const r = computeScore(normal, { hits: 12, falseAlarms: 0, hitLevels: 6 * 2 + 6 * 3, falseAlarmLevels: 0 });
    expect(r.total).toBe(600);
    expect(r.multiplier).toBeUndefined();
    expect(computeScore(normal, { hits: 6, falseAlarms: 2, hitLevels: 12, falseAlarmLevels: 4 }).total).toBe(240 - 80);
  });
  it('never goes below 0', () => {
    expect(computeScore(normal, { hits: 6, falseAlarms: 16, hitLevels: 12, falseAlarmLevels: 32 }).total).toBe(0);
  });
  it('applies the pace multiplier', () => {
    const input = { hits: 6, falseAlarms: 0, hitLevels: 12, falseAlarmLevels: 0 };
    expect(computeScore(normalizeSettings({ pace: 'fast' }), input).total).toBe(288);
    expect(computeScore(normalizeSettings({ pace: 'slow' }), input).total).toBe(216);
  });
  it('reads finish stats', () => {
    expect(score(normal, { result: 'won', durationMs: 60_000, stats: { hits: 5, falseAlarms: 1, hitLevels: 10, falseAlarmLevels: 2, meanRtMs: '—' } }).total).toBe(160);
  });
  it('explains the adaptive rule only when it is on', () => {
    expect(scoringRules(normal).join(' ')).toContain('goes up after a block');
    expect(scoringRules(normalizeSettings({ adaptive: false })).join(' ')).toContain('stays the same');
  });
});
