import { describe, expect, it } from 'vitest';
import { buildSequence, createGame, tap } from './engine';
import { normalizeSettings } from './settings';

describe('buildSequence', () => {
  it('builds each content type', () => {
    expect(buildSequence('numbers', 4)).toEqual(['1', '2', '3', '4']);
    expect(buildSequence('letters', 3)).toEqual(['A', 'B', 'C']);
    expect(buildSequence('alternating', 5)).toEqual(['1', 'A', '2', 'B', '3']);
  });
  it('handles 7×7 letters past Z', () => {
    const seq = buildSequence('letters', 49);
    expect(new Set(seq).size).toBe(49);
    expect(seq[26]).toBe('AA');
  });
});

describe('tap', () => {
  const play = (shuffle: boolean) => {
    let s = createGame(normalizeSettings({ size: 3, shuffle }));
    expect([...s.cells].sort()).toEqual([...s.sequence].sort());
    // one wrong tap first
    const wrong = s.cells.findIndex((v) => v !== s.sequence[0]);
    const miss = tap(s, wrong);
    expect(miss.outcome).toBe('miss');
    s = miss.state;
    expect(s.errors).toBe(1);
    const outcomes: string[] = [];
    for (const v of s.sequence) {
      const r = tap(s, s.cells.indexOf(v));
      outcomes.push(r.outcome);
      s = r.state;
    }
    return { s, outcomes };
  };
  it('requires the values in order and finishes on the last one', () => {
    const { s, outcomes } = play(false);
    expect(outcomes.slice(0, -1).every((o) => o === 'hit')).toBe(true);
    expect(outcomes.at(-1)).toBe('done');
    expect(s.next).toBe(9);
  });
  it('still works when the grid reshuffles after each hit', () => {
    const { outcomes } = play(true);
    expect(outcomes.at(-1)).toBe('done');
  });
  it('ignores already-found cells', () => {
    let s = createGame(normalizeSettings({ size: 3 }));
    const i = s.cells.indexOf('1');
    s = tap(s, i).state;
    const again = tap(s, i);
    expect(again.outcome).toBe('ignored');
    expect(again.state.errors).toBe(0);
  });
});
