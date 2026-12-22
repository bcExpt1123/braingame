import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { createGame, flip, hide, isDone, pairsFound, parFlips, summarize, type SoundPairsState } from './engine';
import { describeSettings, GRIDS, normalizeSettings, pairCount } from './settings';
import { soundLabel, SYLLABLE_SOUNDS, TONE_SOUNDS } from './sounds';

const partner = (s: SoundPairsState, i: number) => s.cards.findIndex((c, k) => k !== i && c === s.cards[i]);

describe('settings and sounds', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ grid: '9x9', sounds: 'music' })).toEqual({ grid: '3x4', sounds: 'tones' });
    expect(normalizeSettings({ grid: '5x6', sounds: 'syllables' })).toEqual({ grid: '5x6', sounds: 'syllables' });
    expect(describeSettings(normalizeSettings({}))).toBe('3×4 · tones');
  });
  it('has enough distinct sounds for the biggest grid', () => {
    const most = Math.max(...GRIDS.map((g) => pairCount(g.id)));
    expect(most).toBe(15);
    expect(new Set(TONE_SOUNDS.map(soundLabel)).size).toBe(15);
    expect(new Set(SYLLABLE_SOUNDS.map(soundLabel)).size).toBe(15);
    for (const g of GRIDS) expect((g.rows * g.cols) % 2).toBe(0);
  });
});

describe('createGame', () => {
  it('deals each sound exactly twice', () => {
    for (const g of GRIDS) {
      const s = createGame(normalizeSettings({ grid: g.id, sounds: 'syllables' }), seededRng(2));
      expect(s.cards).toHaveLength(g.rows * g.cols);
      expect(s.sounds).toHaveLength(pairCount(g.id));
      for (let p = 0; p < s.sounds.length; p++) expect(s.cards.filter((c) => c === p)).toHaveLength(2);
      expect(s.sounds.every((x) => x.kind === 'syllable')).toBe(true);
    }
  });
});

describe('flip', () => {
  it('matches pairs, replays face-up cards and waits after a miss', () => {
    let s = createGame(normalizeSettings({ grid: '2x3' }), seededRng(4));
    const a = 0;
    const wrong = s.cards.findIndex((c) => c !== s.cards[a]);
    let r = flip(s, a);
    expect(r.result).toBe('first');
    expect(flip(r.state, a).result).toBe('replay');
    r = flip(r.state, wrong);
    expect(r.result).toBe('miss');
    expect(r.state.misses).toBe(1);
    expect(flip(r.state, partner(r.state, a)).result).toBe('ignored');
    s = hide(r.state);
    expect(s.up).toEqual([]);
    // Now a's partner is flipped after hearing a: matching it is a pair.
    r = flip(s, a);
    r = flip(r.state, partner(s, a));
    expect(r.result).toBe('match');
    expect(pairsFound(r.state)).toBe(1);
    expect(flip(r.state, a).result).toBe('ignored');
    expect(r.state.flips).toBe(4);
  });
  it('counts a miss as forgotten when the partner was heard before', () => {
    let s = createGame(normalizeSettings({ grid: '3x4' }), seededRng(6));
    const a = 0;
    const p = partner(s, a);
    const others = s.cards.map((_, i) => i).filter((i) => i !== a && i !== p && s.cards[i] !== s.cards[a]);
    // Hear the partner first (with some other card), then flip a with a wrong card.
    s = hide(flip(flip(s, p).state, others[0]).state);
    const r = flip(flip(s, a).state, others[1]);
    expect(r.result).toBe('miss');
    expect(r.state.forgotten).toBe(1);
  });
  it('finishes when every pair is found and summarizes', () => {
    let s = createGame(normalizeSettings({ grid: '3x4' }), seededRng(8));
    for (let i = 0; i < s.cards.length; i++) {
      if (s.matched[i]) continue;
      s = flip(flip(s, i).state, partner(s, i)).state;
    }
    expect(isDone(s)).toBe(true);
    expect(summarize(s)).toEqual({ pairs: 6, flips: 12, par: parFlips(6), misses: 0, forgotten: 0 });
  });
});
