import { describe, expect, it } from 'vitest';
import { computeScore, multiplier, peopleMultiplier } from './score';
import { normalizeSettings } from './settings';

describe('face profiles score', () => {
  it('scales by people and study time', () => {
    expect(peopleMultiplier(2)).toBe(0.9);
    expect(peopleMultiplier(3)).toBe(1);
    expect(peopleMultiplier(6)).toBe(1.3);
    expect(multiplier(normalizeSettings({ people: 3, studyS: 10 }))).toBe(1);
    expect(multiplier(normalizeSettings({ people: 6, studyS: 6 }))).toBe(1.63);
    expect(computeScore(normalizeSettings({ people: 3, studyS: 10 }), { correct: 7 }).total).toBe(140);
  });
});
