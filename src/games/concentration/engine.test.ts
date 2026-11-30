import { describe, expect, it } from 'vitest';
import { createGame, flip, isComplete, resolveMismatch, type ConcentrationState } from './engine';
import { generateValues, letterLabel } from './contentGenerators';
import { CONTENT_TYPES, normalizeSettings, type ConcentrationSettings } from './settings';

const settings = (s: Partial<ConcentrationSettings> = {}) => normalizeSettings({ size: 4, contentType: 'number', ...s });

function pairIndices(state: ConcentrationState): [number, number][] {
  const byValue = new Map<string, number[]>();
  state.cards.forEach((c, i) => c.value != null && byValue.set(c.value, [...(byValue.get(c.value) ?? []), i]));
  return [...byValue.values()].map((v) => [v[0], v[1]]);
}

describe('content generators', () => {
  it.each(CONTENT_TYPES)('%s gives unique values for every board size', (type) => {
    for (let n = 2; n <= 10; n++) {
      const pairs = Math.floor((n * n) / 2);
      const values = generateValues(type, pairs);
      expect(values).toHaveLength(pairs);
      expect(new Set(values).size).toBe(pairs);
    }
  });
  it('labels letters past Z', () => {
    expect([0, 25, 26, 27, 51, 52].map(letterLabel)).toEqual(['A', 'Z', 'AA', 'AB', 'AZ', 'BA']);
  });
});

describe('createGame', () => {
  it('makes exactly two of each value', () => {
    for (let n = 2; n <= 10; n++) {
      const g = createGame(settings({ size: n }));
      expect(g.cards).toHaveLength(n * n);
      const pairs = pairIndices(g);
      expect(pairs).toHaveLength(Math.floor((n * n) / 2));
      const counts = new Map<string, number>();
      g.cards.forEach((c) => c.value != null && counts.set(c.value, (counts.get(c.value) ?? 0) + 1));
      expect([...counts.values()].every((c) => c === 2)).toBe(true);
    }
  });
  it('puts one blank in the centre of odd boards', () => {
    const g = createGame(settings({ size: 5 }));
    expect(g.cards.filter((c) => c.value == null)).toHaveLength(1);
    expect(g.cards[12].value).toBeNull();
  });
  it('defaults to 6×6 with 18 pairs', () => {
    const g = createGame(normalizeSettings({}));
    expect(g.cards).toHaveLength(36);
    expect(g.totalPairs).toBe(18);
  });
});

describe('flip', () => {
  it('matches a pair and keeps it face up', () => {
    const g = createGame(settings());
    const [a, b] = pairIndices(g)[0];
    const r1 = flip(g, a);
    expect(r1.outcome).toBe('flipped');
    const r2 = flip(r1.state, b);
    expect(r2.outcome).toBe('match');
    expect(r2.state.cards[a].state).toBe('matched');
    expect(r2.state.matches).toBe(1);
    expect(r2.state.moves).toBe(1);
    expect(flip(r2.state, a).outcome).toBe('ignored');
  });
  it('locks on a mismatch until resolved', () => {
    const g = createGame(settings());
    const [p, q] = pairIndices(g);
    const r1 = flip(flip(g, p[0]).state, q[0]);
    expect(r1.outcome).toBe('mismatch');
    expect(r1.state.misses).toBe(1);
    expect(flip(r1.state, p[1]).outcome).toBe('ignored');
    const resolved = resolveMismatch(r1.state);
    expect(resolved.cards[p[0]].state).toBe('hidden');
    expect(resolved.locked).toBe(false);
    expect(flip(resolved, p[1]).outcome).toBe('flipped');
  });
  it('ignores the same card twice and the blank cell', () => {
    const g = createGame(settings({ size: 3 }));
    const first = g.cards.findIndex((c) => c.value != null);
    const r = flip(g, first);
    expect(flip(r.state, first).outcome).toBe('ignored');
    expect(flip(g, 4).outcome).toBe('ignored');
  });
  it('detects completion', () => {
    let g = createGame(settings({ size: 4 }));
    for (const [a, b] of pairIndices(g)) g = flip(flip(g, a).state, b).state;
    expect(isComplete(g)).toBe(true);
    expect(g.moves).toBe(8);
    expect(g.clicks).toBe(16);
    expect(g.misses).toBe(0);
  });
});
