import { describe, expect, it } from 'vitest';
import { computeScore, difficultyMultiplier, score } from './score';
import { normalizeSettings } from './settings';

const s = normalizeSettings({ speed: 'slow' }); // large, slow → ×1

describe('steady trace score', () => {
  it('gives 10 per second inside and 15 per full 5 s streak block', () => {
    const r = computeScore(s, { onTargetSec: 42.3, streakBlocks: 4, capped: false });
    expect(r.total).toBe(423 + 60);
    expect(r.parts.map((p) => p.label)).toEqual(['Time on target', 'Streak bonus']);
  });
  it('leaves out the streak line without blocks', () => {
    expect(computeScore(s, { onTargetSec: 10, streakBlocks: 0, capped: false }).parts).toHaveLength(1);
  });
  it('rewards staying in over slipping in and out', () => {
    const steady = computeScore(s, { onTargetSec: 40, streakBlocks: 7, capped: false }).total;
    const choppy = computeScore(s, { onTargetSec: 42, streakBlocks: 0, capped: false }).total;
    expect(steady).toBeGreaterThan(choppy);
  });
  it('applies size and speed multipliers, but not the speed one when capped', () => {
    const hard = normalizeSettings({ size: 'small', speed: 'fast' });
    expect(difficultyMultiplier(hard)).toBe(1.69);
    expect(difficultyMultiplier(hard, true)).toBe(1.3);
    expect(difficultyMultiplier(normalizeSettings({}))).toBe(1.15);
    expect(computeScore(hard, { onTargetSec: 10, streakBlocks: 0, capped: false }).total).toBe(169);
    const hardest = normalizeSettings({ size: 'smallest', speed: 'fastest' });
    expect(difficultyMultiplier(hardest)).toBe(2.56);
    expect(difficultyMultiplier(hardest, true)).toBe(1.6);
    expect(difficultyMultiplier(normalizeSettings({ size: 'smaller', speed: 'faster' }))).toBe(2.1);
  });
  it('reads finish stats', () => {
    const out = score(normalizeSettings({}), { result: 'won', durationMs: 60_000, stats: { onTargetSec: 30, streakBlocks: 2, speedCapped: 'yes' } });
    expect(out.total).toBe(330);
    expect(out.multiplier).toBeUndefined();
    expect(score(s, { result: 'won', durationMs: 60_000, stats: {} }).total).toBe(0);
  });
});
