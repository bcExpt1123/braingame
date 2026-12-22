import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, buildTrials, createGame, currentTrial, isOver, pairName, PAIRS, pairsFor, spokenText, summarize, type SoundAlikeState } from './engine';
import { DEFAULT_SETTINGS, LEVELS, normalizeSettings, speedOf } from './settings';

/** Plays every trial, answering wrongly where `wrongAt` says so. */
function play(state: SoundAlikeState, wrongAt: (i: number) => boolean): SoundAlikeState {
  for (let i = 0; !isOver(state); i++) {
    const side = currentTrial(state)!.side;
    state = answer(state, wrongAt(i) ? (side === 'a' ? 'b' : 'a') : side, 500 + i).state;
  }
  return state;
}

describe('sound alike pairs', () => {
  it('has distinct pairs at every level', () => {
    expect(new Set(PAIRS.map(pairName)).size).toBe(PAIRS.length);
    for (const p of PAIRS) expect(p.a).not.toBe(p.b);
    for (const l of LEVELS) expect(pairsFor(l.id).length).toBeGreaterThanOrEqual(3);
    expect(pairsFor('mixed')).toHaveLength(PAIRS.length);
    expect(pairsFor('hard').map(pairName)).toEqual(expect.arrayContaining(['ba/da', 'pa/ta']));
  });
  it('spells syllables so the voice reads them as one sound', () => {
    expect(spokenText('ba')).toBe('bah');
  });
});

describe('sound alike trials', () => {
  it('plays each side of each pair equally often in every full block', () => {
    for (const set of ['easy', 'medium', 'hard', 'mixed'] as const) {
      const block = pairsFor(set).length * 2;
      const trials = buildTrials(set, block * 2, seededRng(4));
      for (const part of [trials.slice(0, block), trials.slice(block)]) {
        expect(new Set(part.map((t) => `${pairName(t.pair)}-${t.side}`)).size).toBe(block);
      }
    }
    expect(buildTrials('medium', 20, seededRng(1))).toHaveLength(20);
  });
  it('plays a full round and sums it up', () => {
    const start = createGame(normalizeSettings({ pairs: 'mixed', trials: 20 }), seededRng(6));
    const end = play(start, (i) => i === 3);
    const s = summarize(end.answers);
    expect(isOver(end)).toBe(true);
    expect(s).toMatchObject({ answered: 20, correct: 19, accuracy: 95, bestStreak: 16 });
    expect(s.right.easy + s.right.medium + s.right.hard).toBe(19);
    expect(s.byPair.reduce((n, p) => n + p.total, 0)).toBe(20);
    expect(s.hardest?.pair).toBe(pairName(start.trials[3].pair));
    expect(answer(end, 'a', 1).answer).toBeUndefined();
  });
  it('records what was heard and what was said', () => {
    const state: SoundAlikeState = { trials: [{ pair: { a: 'ba', b: 'da', level: 'hard' }, side: 'b' }], answers: [] };
    expect(answer(state, 'a', 612.4).answer).toEqual({ trial: 1, level: 'hard', pair: 'ba/da', heard: 'da', said: 'ba', correct: false, rtMs: 612 });
    expect(answer(state, 'b', 612.4).answer?.correct).toBe(true);
  });
  it('has no hardest pair without mistakes or answers', () => {
    expect(summarize([])).toMatchObject({ accuracy: 0, hardest: null, byPair: [] });
    expect(summarize(play(createGame(DEFAULT_SETTINGS, seededRng(2)), () => false).answers).hardest).toBeNull();
  });
});

describe('sound alike settings', () => {
  it('normalizes unknown values', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ pairs: 'x', trials: 7, speed: 'warp' })).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ pairs: 'hard', trials: '40', speed: 'fast' })).toEqual({ pairs: 'hard', trials: 40, speed: 'fast' });
    expect(speedOf('slow').rate).toBeLessThan(speedOf('fast').rate);
  });
});
