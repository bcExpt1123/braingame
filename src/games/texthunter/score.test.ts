import { describe, expect, it } from 'vitest';
import { computeScore, score } from './score';
import { normalizeSettings } from './settings';

describe('text hunter score', () => {
  it('adds 50 per find and the speed bonus, minus 15 per wrong tap', () => {
    const b = computeScore({ finds: 8, bonus: 210, wrongTaps: 3 });
    expect(b.total).toBe(8 * 50 + 210 - 45);
    expect(b.parts.map((p) => p.points)).toEqual([400, 210, -45]);
  });

  it('never goes below zero', () => {
    expect(computeScore({ finds: 0, bonus: 0, wrongTaps: 12 }).total).toBe(0);
  });

  it('reads the finished game stats and survives missing ones', () => {
    const s = normalizeSettings({});
    expect(score(s, { result: 'won', durationMs: 1, stats: { finds: 5, bonus: 100, wrongTaps: 2 } }).total).toBe(320);
    expect(score(s, { result: 'won', durationMs: 1, stats: {} }).total).toBe(0);
  });

  it('normalizes settings', () => {
    expect(normalizeSettings({ target: 'x', length: 'huge', rounds: 7, timeLimitSec: 5 })).toEqual(normalizeSettings({}));
    expect(normalizeSettings({ target: 'fact', length: 'long', rounds: 15, timeLimitSec: 0 })).toEqual({ target: 'fact', length: 'long', rounds: 15, timeLimitSec: 0 });
  });
});
