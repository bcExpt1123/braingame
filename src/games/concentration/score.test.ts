import { describe, expect, it } from 'vitest';
import { computeScore } from './score';
import { normalizeSettings } from './settings';

const time = normalizeSettings({ mode: 'time', size: 6, contentType: 'number' });
const count = normalizeSettings({ mode: 'count', size: 6, contentType: 'number' });
const base = { pairs: 18, matches: 18, clicks: 72, durationMs: 90_000, won: true };

describe('concentration score', () => {
  it('time mode: par time gives exactly the base', () => {
    expect(computeScore(time, base).total).toBe(1800);
  });
  it('time mode: faster is better, capped at +100% and −50%', () => {
    expect(computeScore(time, { ...base, durationMs: 45_000 }).total).toBe(2700);
    expect(computeScore(time, { ...base, durationMs: 0 }).total).toBe(3600);
    expect(computeScore(time, { ...base, durationMs: 10_000_000 }).total).toBe(900);
  });
  it('count mode: ignores time, rewards fewer clicks', () => {
    expect(computeScore(count, { ...base, durationMs: 1 }).total).toBe(1800); // 72 clicks = par
    expect(computeScore(count, { ...base, clicks: 36 }).total).toBe(3600); // perfect
    expect(computeScore(count, { ...base, clicks: 54 }).total).toBe(2700);
    expect(computeScore(count, { ...base, clicks: 1000 }).total).toBe(900);
  });
  it('applies the content multiplier', () => {
    const ln = normalizeSettings({ ...time, contentType: 'letter-number' });
    expect(computeScore(ln, base).total).toBe(2250);
  });
  it('gives no bonus for an unsolved board', () => {
    expect(computeScore(time, { ...base, matches: 5, durationMs: 1, won: false }).total).toBe(500);
  });
});
