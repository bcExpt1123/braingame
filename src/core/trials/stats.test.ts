import { describe, expect, it } from 'vitest';
import { mean, median, round } from './stats';

describe('stats', () => {
  it('mean and median', () => {
    expect(mean([])).toBe(0);
    expect(mean([1, 2, 3, 6])).toBe(3);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(round(1.2345, 2)).toBe(1.23);
  });
});
