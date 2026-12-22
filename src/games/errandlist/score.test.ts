import { describe, expect, it } from 'vitest';
import { computeScore, score, stepPoints } from './score';
import { normalizeSettings } from './settings';

describe('errand list score', () => {
  it('scales step points by list length and shelf size', () => {
    expect(stepPoints(2)).toBe(10);
    expect(stepPoints(8)).toBe(40);
    expect(computeScore(normalizeSettings({ length: 4, shelf: 9 }), { right: 10 }).total).toBe(200);
    expect(computeScore(normalizeSettings({ length: 4, shelf: 12 }), { right: 10 }).total).toBe(230);
    expect(score(normalizeSettings({ length: 4, shelf: 6 }), { result: 'won', durationMs: 1, stats: { right: 10 } }).total).toBe(180);
  });
});
