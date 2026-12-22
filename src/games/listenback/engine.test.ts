import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { blockLength, ITEM_COUNT } from '../nback/engine';
import { createGame, currentTrial, endTrial, isDone, press, summarize, TARGETS_PER_BLOCK, wordFor, WORDS, type ListenBackState } from './engine';
import { describeSettings, normalizeSettings } from './settings';
import { pickVoice } from './speech';

/** Plays the current block to its end, pressing on every match (and on `extraPresses` non-matches). */
function playBlock(s: ListenBackState, extraPresses = 0) {
  const blocks = s.blocks.length;
  let r: ReturnType<typeof endTrial> = { state: s };
  while (!isDone(s) && s.blocks.length === blocks) {
    const t = currentTrial(s)!;
    if (t.target || extraPresses-- > 0) s = press(s, 450).state;
    r = endTrial(s);
    s = r.state;
  }
  return r;
}

describe('words', () => {
  it('has one distinct spoken card for every N-Back item', () => {
    expect(WORDS).toHaveLength(ITEM_COUNT);
    expect(new Set(WORDS.map((w) => w.toLowerCase())).size).toBe(ITEM_COUNT);
    expect(wordFor(0)).toBe('Ace');
    expect(wordFor(99)).toBe('?');
  });
});

describe('createGame', () => {
  it('starts a block of 20 + N cards with 6 matches at the chosen N', () => {
    for (let n = 1; n <= 4; n++) {
      const s = createGame(normalizeSettings({ startN: n, blocks: 5 }), seededRng(n));
      expect(s.n).toBe(n);
      expect(s.totalBlocks).toBe(5);
      expect(s.trials).toHaveLength(blockLength(n));
      expect(s.trials.filter((t) => t.target)).toHaveLength(TARGETS_PER_BLOCK);
      s.trials.forEach((t, i) => expect(t.target).toBe(i >= n && s.trials[i - n].item === t.item));
    }
  });
  it('runs the shared N-Back rules: a clean block moves N up, a noisy one down, a fixed round stays', () => {
    let s = createGame(normalizeSettings({ startN: 2, blocks: 3 }), seededRng(7));
    let r = playBlock(s);
    expect(r.blockEnd).toMatchObject({ nextN: 3, change: 'up' });
    s = r.state;
    r = playBlock(s, 6);
    expect(r.blockEnd).toMatchObject({ nextN: 2, change: 'down' });
    r = playBlock(r.state);
    expect(isDone(r.state)).toBe(true);
    expect(summarize(r.state.blocks)).toMatchObject({ blocks: 3, hits: 18, falseAlarms: 6, hitLevels: 6 * 2 + 6 * 3 + 6 * 2, falseAlarmLevels: 6 * 3 });

    const fixed = playBlock(createGame(normalizeSettings({ startN: 4, adaptive: false }), seededRng(3)));
    expect(fixed.blockEnd).toMatchObject({ nextN: 4, change: 'same' });
  });
});

describe('settings', () => {
  it('normalizes bad input and limits the start level to 1–4', () => {
    expect(normalizeSettings({ startN: 9, blocks: 4, adaptive: 'no', pace: 'warp' })).toEqual({ startN: 4, blocks: 3, adaptive: true, pace: 'normal' });
    expect(normalizeSettings({ startN: 0 }).startN).toBe(1);
    expect(normalizeSettings(null)).toEqual({ startN: 2, blocks: 3, adaptive: true, pace: 'normal' });
    expect(describeSettings(normalizeSettings({ startN: 3, blocks: 5, adaptive: false, pace: 'fast' }))).toBe('3-back · 5 blocks · fast');
    expect(describeSettings(normalizeSettings({}))).toBe('from 2-back · 3 blocks · normal');
  });
});

describe('pickVoice', () => {
  const v = (lang: string, localService = true, isDefault = false) => ({ lang, localService, default: isDefault });
  it('prefers a local US English voice, then local English, then any English, then the default', () => {
    expect(pickVoice([v('fr-FR'), v('en-GB'), v('en-US', false), v('en-US')])).toEqual(v('en-US'));
    expect(pickVoice([v('fr-FR'), v('en-US', false), v('en_GB')])).toEqual(v('en_GB'));
    expect(pickVoice([v('fr-FR'), v('en-US', false)])).toEqual(v('en-US', false));
    expect(pickVoice([v('fr-FR'), v('de-DE', true, true)])).toEqual(v('de-DE', true, true));
    expect(pickVoice([v('fr-FR')])).toEqual(v('fr-FR'));
    expect(pickVoice([])).toBeNull();
  });
});
