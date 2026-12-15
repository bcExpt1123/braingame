import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createRaceBoard, movePad, readProgress, readRaceConfig } from './multiplayer';
import { normalizeSettings } from './settings';

describe('race board', () => {
  it('deals the same layout from the same seed, and a different one otherwise', () => {
    const s = normalizeSettings({ size: 5 });
    expect(createRaceBoard(s, 123).cells).toEqual(createRaceBoard(s, 123).cells);
    expect(createRaceBoard(s, 123).cells).not.toEqual(createRaceBoard(s, 124).cells);
  });

  it('seededRng is deterministic and in [0, 1)', () => {
    const a = seededRng(7);
    const b = seededRng(7);
    const xs = Array.from({ length: 100 }, () => a());
    expect(xs).toEqual(Array.from({ length: 100 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('reads a host config defensively', () => {
    expect(readRaceConfig({ seed: 5, settings: { size: 99 } })).toEqual({ seed: 5, settings: normalizeSettings({ size: 99 }) });
    expect(readRaceConfig(null).seed).toBe(0);
  });
});

describe('readProgress', () => {
  it('accepts progress for this round only', () => {
    expect(readProgress({ round: 2, found: 3, errors: 1 }, 2, 25)).toEqual({ round: 2, found: 3, errors: 1 });
    expect(readProgress({ round: 1, found: 3, errors: 1 }, 2, 25)).toBeNull();
    expect(readProgress({ round: 2, found: 'x', errors: 1 }, 2, 25)).toBeNull();
  });

  it('clamps progress and only accepts a finish time for a full board', () => {
    expect(readProgress({ round: 1, found: 99, errors: -4, finishedMs: 9000 }, 1, 25)).toEqual({ round: 1, found: 25, errors: 0, finishedMs: 9000 });
    expect(readProgress({ round: 1, found: 10, errors: 0, finishedMs: 9000 }, 1, 25)).toEqual({ round: 1, found: 10, errors: 0 });
  });
});

describe('movePad', () => {
  it('moves like the arrow keys and wraps', () => {
    expect(movePad(4, 3, 'up')).toBe(1);
    expect(movePad(0, 3, 'left')).toBe(2);
    expect(movePad(8, 3, 'down')).toBe(2);
  });
});
